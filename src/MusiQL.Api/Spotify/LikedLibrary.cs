using Microsoft.EntityFrameworkCore;
using MusiQL.Data.App;

namespace MusiQL.Api.Spotify;

// The exporting user's synced Liked Songs, used to put the exact track they
// liked on the playlist instead of whichever release a search ranks first.
public sealed class LikedLibrary
{
    private const int DurationToleranceMs = 15000;

    // Words that mark a different take of a song. Matched as word prefixes, so
    // "Remixed" counts and "Alive" does not.
    private static readonly string[] AlternateTakeMarkers =
        ["live", "remix", "acoustic", "demo", "instrumental", "karaoke", "session", "rehearsal", "cover", "unplugged"];

    private readonly Dictionary<Guid, SpotifySavedTrack> _byMbid = [];
    private readonly Dictionary<string, List<SpotifySavedTrack>> _bySong = new(StringComparer.Ordinal);

    public LikedLibrary(IReadOnlyList<SpotifySavedTrack> saved)
    {
        // Oldest like first, so it wins when two liked tracks map to one recording.
        foreach (var track in saved.OrderBy(t => t.AddedAt))
        {
            if (track.RecordingMbid is { } mbid)
            {
                _byMbid.TryAdd(mbid, track);
            }

            var key = SongKey(track.Title, track.Artist);
            if (key is not null)
            {
                if (!_bySong.TryGetValue(key, out var list))
                {
                    _bySong[key] = list = [];
                }

                list.Add(track);
            }

            Preferences.LikedTrackIds.Add(track.SpotifyTrackId);
            if (!string.IsNullOrWhiteSpace(track.Isrc))
            {
                Preferences.LikedByIsrc.TryAdd(track.Isrc, track.SpotifyTrackId);
            }

            if (!string.IsNullOrWhiteSpace(track.AlbumId))
            {
                Preferences.Albums.Add(track.AlbumId);
            }
        }
    }

    public MatchPreferences Preferences { get; } = new();

    public static async Task<LikedLibrary> LoadAsync(AppDbContext db, Guid userId, CancellationToken ct)
    {
        var saved = await db.SpotifySavedTracks.AsNoTracking().Where(t => t.UserId == userId).ToListAsync(ct);
        return new LikedLibrary(saved);
    }

    // The liked track for this recording: the one sync matched to it, else one
    // with the same title and primary artist whose length agrees and which is
    // not a live, remix or other alternate take the recording isn't.
    public SpotifySavedTrack? Find(RecordingRef recording)
    {
        if (_byMbid.TryGetValue(recording.Mbid, out var exact))
        {
            return exact;
        }

        var key = SongKey(recording.Title, recording.Artist);
        if (key is null || !_bySong.TryGetValue(key, out var candidates))
        {
            return null;
        }

        return candidates
            .Where(t => !IsAlternateTake(recording.Title, t.Title))
            .Where(t => DurationGap(recording.DurationMs, t.DurationMs) <= DurationToleranceMs)
            .OrderBy(t => DurationGap(recording.DurationMs, t.DurationMs))
            .FirstOrDefault();
    }

    // True when the liked title marks a different take ("In Bloom - Live at
    // Sound Emporium") that the recording's own title does not.
    private static bool IsAlternateTake(string recordingTitle, string likedTitle)
    {
        var recording = Words(recordingTitle);
        var liked = Words(likedTitle);
        return AlternateTakeMarkers.Any(marker =>
            liked.Any(w => w.StartsWith(marker, StringComparison.Ordinal))
            && !recording.Any(w => w.StartsWith(marker, StringComparison.Ordinal)));
    }

    private static string[] Words(string title) =>
        new string(title.Select(c => char.IsLetterOrDigit(c) ? char.ToLowerInvariant(c) : ' ').ToArray())
            .Split(' ', StringSplitOptions.RemoveEmptyEntries);

    private static string? SongKey(string title, string artist)
    {
        var comma = artist.IndexOf(", ", StringComparison.Ordinal);
        var primary = TextSimilarity.Normalize(comma >= 0 ? artist[..comma] : artist);
        var core = TextSimilarity.Normalize(title);
        return primary.Length == 0 || core.Length == 0 ? null : core + "\u0001" + primary;
    }

    private static int DurationGap(int? a, int? b) =>
        a is null || b is null ? 0 : Math.Abs(a.Value - b.Value);
}
