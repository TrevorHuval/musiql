using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MusiQL.Data.Migrations.App
{
    /// <inheritdoc />
    public partial class MatchAlbumRelease : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "album_id",
                schema: "app",
                table: "track_match",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "album_type",
                schema: "app",
                table: "track_match",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "album_id",
                schema: "app",
                table: "spotify_saved_track",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "album_id",
                schema: "app",
                table: "track_match");

            migrationBuilder.DropColumn(
                name: "album_type",
                schema: "app",
                table: "track_match");

            migrationBuilder.DropColumn(
                name: "album_id",
                schema: "app",
                table: "spotify_saved_track");
        }
    }
}
