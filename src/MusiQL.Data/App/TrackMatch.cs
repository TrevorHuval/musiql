namespace MusiQL.Data.App;

public class TrackMatch
{
    public Guid RecordingMbid { get; set; }
    public string? SpotifyTrackId { get; set; }
    public string? SpotifyUri { get; set; }
    public string? Isrc { get; set; }

    // The Spotify album the match came from, and its type ("album", "single",
    // "compilation"; empty when Spotify gave none). Null on matches made before
    // the matcher ranked releases.
    public string? AlbumId { get; set; }
    public string? AlbumType { get; set; }
    public double Confidence { get; set; }
    public string Method { get; set; } = "";
    public DateTime MatchedAt { get; set; }
}
