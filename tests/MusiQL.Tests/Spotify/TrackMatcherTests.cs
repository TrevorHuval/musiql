using MusiQL.Api.Spotify;
using Xunit;

namespace MusiQL.Tests.Spotify;

public class TrackMatcherTests
{
    private static SpotifyTrack Track(
        string id, string name, string artist, int? duration = null, string? isrc = null) =>
        new(id, $"spotify:track:{id}", name, [artist], duration, isrc);

    [Fact]
    public async Task Isrc_match_wins_with_full_confidence()
    {
        var mbid = Guid.NewGuid();
        var isrc = new FakeIsrcLookup();
        isrc.Map[mbid] = ["GBAYE0000123"];

        var client = new FakeSpotifyClient
        {
            IsrcSearch = value => [Track("spotify-1", "Anything At All", "Whoever", 200000, value)]
        };

        var matcher = new TrackMatcher(isrc);
        var result = await matcher.MatchAsync(
            new RecordingRef(mbid, "Come as You Are", "Nirvana", 219000), client, default);

        Assert.True(result.Matched);
        Assert.Equal(MatchMethod.Isrc, result.Method);
        Assert.Equal("spotify-1", result.SpotifyTrackId);
        Assert.Equal(1.0, result.Confidence);
        Assert.Equal("GBAYE0000123", result.Isrc);
        Assert.Equal(0, client.TextSearchCalls);
    }

    [Fact]
    public async Task Falls_back_to_text_search_when_no_isrc()
    {
        var client = new FakeSpotifyClient
        {
            TextSearch = (title, artist) => [Track("spotify-2", title, artist, 301000, "USABC1234567")]
        };

        var matcher = new TrackMatcher(new FakeIsrcLookup());
        var result = await matcher.MatchAsync(
            new RecordingRef(Guid.NewGuid(), "Smells Like Teen Spirit", "Nirvana", 301000), client, default);

        Assert.True(result.Matched);
        Assert.Equal(MatchMethod.Search, result.Method);
        Assert.Equal("spotify-2", result.SpotifyTrackId);
        Assert.True(result.Confidence >= MatchScoring.AcceptThreshold);
    }

    [Fact]
    public async Task Rejects_poor_candidates_as_unmatched()
    {
        var client = new FakeSpotifyClient
        {
            TextSearch = (_, _) => [Track("spotify-3", "Totally Different Song", "Some Other Band", 120000)]
        };

        var matcher = new TrackMatcher(new FakeIsrcLookup());
        var result = await matcher.MatchAsync(
            new RecordingRef(Guid.NewGuid(), "Lithium", "Nirvana", 257000), client, default);

        Assert.False(result.Matched);
        Assert.Equal(MatchMethod.None, result.Method);
        Assert.Null(result.SpotifyTrackId);
    }

    [Fact]
    public async Task Prefers_candidate_closest_in_duration()
    {
        var client = new FakeSpotifyClient
        {
            TextSearch = (title, artist) =>
            [
                Track("short", title, artist, 180000),
                Track("exact", title, artist, 300000)
            ]
        };

        var matcher = new TrackMatcher(new FakeIsrcLookup());
        var result = await matcher.MatchAsync(
            new RecordingRef(Guid.NewGuid(), "Black", "Pearl Jam", 300000), client, default);

        Assert.Equal("exact", result.SpotifyTrackId);
    }

    private static SpotifyTrack OnAlbum(
        string id, string name, string artist, string albumId, string albumType, string releaseDate,
        string? albumArtist = null, int? duration = 211000, string? isrc = "USAAA1600001") =>
        new(id, $"spotify:track:{id}", name, [artist], duration, isrc,
            new SpotifyAlbum(albumId, albumId, albumType, releaseDate, [albumArtist ?? artist]));

    private static readonly SpotifyTrack Compilation =
        OnAlbum("comp", "In Bloom", "Sturgill Simpson", "soft-country-hits", "compilation", "2019-05-01", "Various Artists");

    private static readonly SpotifyTrack StudioAlbum =
        OnAlbum("album", "In Bloom", "Sturgill Simpson", "sailors-guide", "album", "2016-04-15");

    private static readonly SpotifyTrack Single =
        OnAlbum("single", "In Bloom", "Sturgill Simpson", "in-bloom-single", "single", "2016-03-01");

    [Fact]
    public async Task Isrc_match_prefers_the_studio_album_over_a_compilation_and_a_single()
    {
        var mbid = Guid.NewGuid();
        var isrc = new FakeIsrcLookup();
        isrc.Map[mbid] = ["USAAA1600001"];
        var client = new FakeSpotifyClient { IsrcSearch = _ => [Compilation, Single, StudioAlbum] };

        var result = await new TrackMatcher(isrc).MatchAsync(
            new RecordingRef(mbid, "In Bloom", "Sturgill Simpson", 211000), client, default);

        Assert.Equal("album", result.SpotifyTrackId);
        Assert.Equal("sailors-guide", result.AlbumId);
        Assert.Equal("album", result.AlbumType);
    }

    [Fact]
    public async Task Various_artists_release_counts_as_a_compilation_whatever_spotify_calls_it()
    {
        var mislabelled = OnAlbum("va", "In Bloom", "Sturgill Simpson", "now-country", "album", "2010-01-01", "Various Artists");
        var client = new FakeSpotifyClient { TextSearch = (_, _) => [mislabelled, StudioAlbum] };

        var result = await new TrackMatcher(new FakeIsrcLookup()).MatchAsync(
            new RecordingRef(Guid.NewGuid(), "In Bloom", "Sturgill Simpson", 211000), client, default);

        Assert.Equal("album", result.SpotifyTrackId);
    }

    [Fact]
    public async Task Liked_track_id_wins_over_every_other_release()
    {
        var mbid = Guid.NewGuid();
        var isrc = new FakeIsrcLookup();
        isrc.Map[mbid] = ["USAAA1600001"];
        var client = new FakeSpotifyClient { IsrcSearch = _ => [StudioAlbum, Compilation] };
        var preferences = new MatchPreferences { LikedTrackIds = { "comp" } };

        var result = await new TrackMatcher(isrc).MatchAsync(
            new RecordingRef(mbid, "In Bloom", "Sturgill Simpson", 211000), client, preferences, default);

        Assert.Equal("comp", result.SpotifyTrackId);
        Assert.Equal(MatchMethod.Library, result.Method);
    }

    [Fact]
    public async Task Liked_isrc_is_used_without_searching()
    {
        var mbid = Guid.NewGuid();
        var isrc = new FakeIsrcLookup();
        isrc.Map[mbid] = ["USAAA1600001"];
        var client = new FakeSpotifyClient { IsrcSearch = _ => [Compilation] };
        var preferences = new MatchPreferences { LikedByIsrc = { ["USAAA1600001"] = "liked-id" } };

        var result = await new TrackMatcher(isrc).MatchAsync(
            new RecordingRef(mbid, "In Bloom", "Sturgill Simpson", 211000), client, preferences, default);

        Assert.Equal("liked-id", result.SpotifyTrackId);
        Assert.Equal("spotify:track:liked-id", result.SpotifyUri);
        Assert.Equal(MatchMethod.Library, result.Method);
        Assert.Equal(0, client.IsrcSearchCalls);
        Assert.Equal(0, client.TextSearchCalls);
    }

    [Fact]
    public async Task Keeps_tracks_on_an_album_the_user_already_has()
    {
        var deluxe = OnAlbum("deluxe", "In Bloom", "Sturgill Simpson", "sailors-guide-deluxe", "album", "2017-01-01");
        var client = new FakeSpotifyClient { TextSearch = (_, _) => [StudioAlbum, deluxe] };
        var preferences = new MatchPreferences { Albums = { "sailors-guide-deluxe" } };

        var result = await new TrackMatcher(new FakeIsrcLookup()).MatchAsync(
            new RecordingRef(Guid.NewGuid(), "In Bloom", "Sturgill Simpson", 211000), client, preferences, default);

        Assert.Equal("deluxe", result.SpotifyTrackId);
    }

    [Fact]
    public async Task Release_preference_never_overrides_a_clearly_better_match()
    {
        var wrongLength = OnAlbum("album-edit", "In Bloom", "Sturgill Simpson", "sailors-guide", "album", "2016-04-15",
            duration: 150000);
        var client = new FakeSpotifyClient { TextSearch = (_, _) => [Compilation, wrongLength] };

        var result = await new TrackMatcher(new FakeIsrcLookup()).MatchAsync(
            new RecordingRef(Guid.NewGuid(), "In Bloom", "Sturgill Simpson", 211000), client, default);

        Assert.Equal("comp", result.SpotifyTrackId);
    }
}
