using MusiQL.Api.Spotify;
using MusiQL.Data.App;
using Xunit;

namespace MusiQL.Tests.Spotify;

public class LikedLibraryTests
{
    private static SpotifySavedTrack Saved(
        string id, string title, string artist, int? duration = 211000, Guid? mbid = null,
        string? isrc = null, string? albumId = null, int daysAgo = 0) => new()
    {
        SpotifyTrackId = id,
        Title = title,
        Artist = artist,
        DurationMs = duration,
        RecordingMbid = mbid,
        Isrc = isrc,
        AlbumId = albumId,
        AddedAt = DateTime.UtcNow.AddDays(-daysAgo)
    };

    [Fact]
    public void Finds_the_liked_track_sync_matched_to_the_recording()
    {
        var mbid = Guid.NewGuid();
        var library = new LikedLibrary([Saved("liked", "Something Else Entirely", "Whoever", mbid: mbid)]);

        var found = library.Find(new RecordingRef(mbid, "In Bloom", "Sturgill Simpson", 211000));

        Assert.Equal("liked", found?.SpotifyTrackId);
    }

    [Fact]
    public void Finds_a_liked_track_by_title_and_primary_artist()
    {
        var library = new LikedLibrary([Saved("liked", "In Bloom - 2016 Remaster", "Sturgill Simpson, Someone")]);

        var found = library.Find(new RecordingRef(Guid.NewGuid(), "In Bloom", "Sturgill Simpson", 212000));

        Assert.Equal("liked", found?.SpotifyTrackId);
    }

    [Fact]
    public void Ignores_a_liked_live_version_or_one_of_a_different_length()
    {
        var library = new LikedLibrary(
        [
            Saved("live", "In Bloom - Live at Sound Emporium", "Sturgill Simpson"),
            Saved("edit", "In Bloom", "Sturgill Simpson", duration: 150000)
        ]);

        Assert.Null(library.Find(new RecordingRef(Guid.NewGuid(), "In Bloom", "Sturgill Simpson", 211000)));
    }

    [Fact]
    public void Exposes_liked_ids_isrcs_and_albums_as_match_preferences()
    {
        var library = new LikedLibrary([Saved("liked", "Breakers Roar", "Sturgill Simpson", isrc: "USAAA1600002", albumId: "sailors-guide")]);

        Assert.Contains("liked", library.Preferences.LikedTrackIds);
        Assert.Equal("liked", library.Preferences.LikedByIsrc["USAAA1600002"]);
        Assert.Contains("sailors-guide", library.Preferences.Albums);
    }
}
