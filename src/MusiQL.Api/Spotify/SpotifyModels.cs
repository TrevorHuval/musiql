namespace MusiQL.Api.Spotify;

public sealed record SpotifyTrack(
    string Id,
    string Uri,
    string Name,
    IReadOnlyList<string> Artists,
    int? DurationMs,
    string? Isrc,
    SpotifyAlbum? Album = null);

// The release a Spotify track belongs to. The same recording usually appears on
// several: the studio album, singles, deluxe editions and compilations, all
// sharing one ISRC. AlbumType is Spotify's "album", "single" or "compilation".
public sealed record SpotifyAlbum(
    string Id,
    string Name,
    string? AlbumType,
    string? ReleaseDate,
    IReadOnlyList<string> Artists);

public sealed record SpotifyProfile(string Id, string? DisplayName);

public sealed record SpotifyUserSession(ISpotifyUserClient Client, string SpotifyUserId);

public sealed record SpotifyAccessContext(string AccessToken, string SpotifyUserId);

public sealed record SpotifyPlaylistRef(string Id, string Name, string Url);

public sealed record SpotifySavedItem(
    string TrackId,
    string Title,
    string Artist,
    int? DurationMs,
    string? Isrc,
    DateTime AddedAt,
    string? AlbumId = null);

public sealed record SpotifySavedPage(IReadOnlyList<SpotifySavedItem> Items, int Total);

public sealed record RecordingRef(Guid Mbid, string Title, string Artist, int? DurationMs);

public sealed record CatalogMatch(long RecordingId, Guid Mbid, double Confidence);

public enum MatchMethod
{
    None,
    Isrc,
    Search,
    Library
}

public sealed record TrackMatchResult(
    string? SpotifyTrackId,
    string? SpotifyUri,
    double Confidence,
    MatchMethod Method,
    string? Isrc,
    string? AlbumId = null,
    string? AlbumType = null)
{
    public bool Matched => SpotifyTrackId is not null;

    public static TrackMatchResult Unmatched(double confidence = 0) =>
        new(null, null, confidence, MatchMethod.None, null);
}
