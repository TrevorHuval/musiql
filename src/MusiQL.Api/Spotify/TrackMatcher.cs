namespace MusiQL.Api.Spotify;

// What the person exporting already listens to. Spotify carries the same
// recording on the studio album, singles, deluxe editions and any number of
// compilations, all with one ISRC and near-identical metadata, so scoring alone
// cannot tell them apart. These break the tie in the person's favour.
public sealed class MatchPreferences
{
    public static MatchPreferences None => new();

    // Spotify track ids in the person's Liked Songs.
    public HashSet<string> LikedTrackIds { get; init; } = new(StringComparer.Ordinal);

    // ISRC of a liked track to that track's id.
    public Dictionary<string, string> LikedByIsrc { get; init; } = new(StringComparer.OrdinalIgnoreCase);

    // Albums the person has liked tracks from, plus albums this export already
    // used, so tracks from one record land on the same release.
    public HashSet<string> Albums { get; init; } = new(StringComparer.Ordinal);
}

public sealed class TrackMatcher(IMusicBrainzIsrcLookup isrcLookup)
{
    private const string TrackUriPrefix = "spotify:track:";

    // Spotify versions of one recording differ by a second or two at most
    // (remasters, trimmed silence); within this much they count as a tie.
    private const double TieTolerance = 0.05;

    // A recording can list several ISRCs; past a few, the extra searches rarely
    // turn up anything new.
    private const int MaxIsrcs = 3;

    public Task<TrackMatchResult> MatchAsync(RecordingRef recording, ISpotifySearch search, CancellationToken ct) =>
        MatchAsync(recording, search, MatchPreferences.None, ct);

    public async Task<TrackMatchResult> MatchAsync(
        RecordingRef recording, ISpotifySearch search, MatchPreferences preferences, CancellationToken ct)
    {
        var isrcs = await isrcLookup.GetIsrcsAsync(recording.Mbid, ct);

        foreach (var isrc in isrcs)
        {
            if (preferences.LikedByIsrc.TryGetValue(isrc, out var likedId))
            {
                return new TrackMatchResult(likedId, TrackUriPrefix + likedId, 1.0, MatchMethod.Library, isrc);
            }
        }

        var isrcHits = new List<SpotifyTrack>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var isrc in isrcs.Take(MaxIsrcs))
        {
            foreach (var hit in await search.SearchByIsrcAsync(isrc, ct))
            {
                if (seen.Add(hit.Id))
                {
                    isrcHits.Add(hit.Isrc is null ? hit with { Isrc = isrc } : hit);
                }
            }
        }

        var byIsrc = Pick(recording, isrcHits, preferences, minimumScore: 0);
        if (byIsrc.Chosen is { } isrcTrack)
        {
            return Result(isrcTrack.Track, 1.0, MatchMethod.Isrc, preferences);
        }

        var results = await search.SearchByTextAsync(recording.Title, recording.Artist, ct);
        var bySearch = Pick(recording, results, preferences, MatchScoring.AcceptThreshold);
        if (bySearch.Chosen is { } searchTrack)
        {
            return Result(searchTrack.Track, Round(searchTrack.Score), MatchMethod.Search, preferences);
        }

        return TrackMatchResult.Unmatched(Round(bySearch.BestScore));
    }

    // Every candidate within TieTolerance of the best score is the same song as
    // far as the metadata can tell. Among those, take the one the person liked,
    // then one from an album they already have, then the original studio album
    // over a single over a compilation, then the earliest release.
    private static (Scored? Chosen, double BestScore) Pick(
        RecordingRef recording, IReadOnlyList<SpotifyTrack> tracks, MatchPreferences preferences, double minimumScore)
    {
        if (tracks.Count == 0)
        {
            return (null, 0);
        }

        var scored = tracks.Select((t, i) => new Scored(t, MatchScoring.Score(recording, t), i)).ToList();
        var best = scored.Max(s => s.Score);
        var floor = Math.Max(best - TieTolerance, minimumScore);

        var chosen = scored
            .Where(s => s.Score >= floor)
            .OrderByDescending(s => preferences.LikedTrackIds.Contains(s.Track.Id))
            .ThenByDescending(s => s.Track.Album is { } album && preferences.Albums.Contains(album.Id))
            .ThenBy(s => ReleaseRank(s.Track))
            .ThenBy(s => s.Track.Album?.ReleaseDate ?? "9999", StringComparer.Ordinal)
            .ThenByDescending(s => s.Score)
            .ThenBy(s => s.Index)
            .FirstOrDefault();

        return (chosen, best);
    }

    // Lower is better. A release whose album artists don't include any of the
    // track's artists ("Various Artists") is a compilation whatever Spotify
    // labels it.
    private static int ReleaseRank(SpotifyTrack track)
    {
        var album = track.Album;
        if (album is null)
        {
            return 2;
        }

        var type = album.AlbumType?.ToLowerInvariant();
        if (type == "compilation" || !SharesArtist(album.Artists, track.Artists))
        {
            return 4;
        }

        return type switch
        {
            "album" => 0,
            "single" => 1,
            _ => 3
        };
    }

    private static bool SharesArtist(IReadOnlyList<string> albumArtists, IReadOnlyList<string> trackArtists)
    {
        if (albumArtists.Count == 0)
        {
            return true;
        }

        return albumArtists.Any(a => trackArtists.Any(t => string.Equals(
            TextSimilarity.Normalize(a), TextSimilarity.Normalize(t), StringComparison.Ordinal)));
    }

    // A pick that is one of the user's liked tracks is reported as a library
    // match: it reflects their library, not the best release for everyone.
    private static TrackMatchResult Result(
        SpotifyTrack track, double confidence, MatchMethod method, MatchPreferences preferences) =>
        new(track.Id, track.Uri, confidence,
            preferences.LikedTrackIds.Contains(track.Id) ? MatchMethod.Library : method,
            track.Isrc, track.Album?.Id, track.Album?.AlbumType ?? "");

    private static double Round(double value) => Math.Round(value, 4);

    private sealed record Scored(SpotifyTrack Track, double Score, int Index);
}
