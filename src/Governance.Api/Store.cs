// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
using System.Text.Json;
using Governance.Core;
using Microsoft.EntityFrameworkCore;

namespace Governance.Api;

public sealed class SystemRow
{
    public int Number { get; set; }

    public int Version { get; set; }

    public required string File { get; set; }

    public List<ChangeRow> History { get; set; } = [];
}

/// <summary>History rows are only ever added, never changed.</summary>
public sealed class ChangeRow
{
    public int Id { get; set; }

    public int SystemNumber { get; set; }

    public int Version { get; set; }

    public required string Change { get; set; }
}

public sealed class RegisterDb(DbContextOptions<RegisterDb> options) : DbContext(options)
{
    public DbSet<SystemRow> Systems => Set<SystemRow>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        var system = model.Entity<SystemRow>();
        system.HasKey(row => row.Number);
        system.Property(row => row.Version).IsConcurrencyToken();
        system.HasMany(row => row.History).WithOne().HasForeignKey(row => row.SystemNumber);
        model.Entity<ChangeRow>().HasIndex(row => new { row.SystemNumber, row.Version }).IsUnique();
    }
}

/// <summary>Loads and saves files. The registrar decides, the database guards against simultaneous saves.</summary>
public sealed class Store(RegisterDb db, Registrar registrar, TimeProvider clock)
{
    public async Task<List<SystemFile>> List() =>
        (await db.Systems.AsNoTracking().OrderBy(row => row.Number).ToListAsync()).Select(FileOf).ToList();

    public async Task<FileWithHistory?> Find(int number)
    {
        var row = await db.Systems.AsNoTracking().Include(system => system.History)
            .SingleOrDefaultAsync(system => system.Number == number);
        if (row is null)
        {
            return null;
        }
        var history = row.History.OrderBy(change => change.Version).Select(ChangeOf).ToArray();
        return new FileWithHistory(FileOf(row), history);
    }

    public async Task<SaveResult> Add(SaveRequest request, string who)
    {
        var result = registrar.Save(null, 0, request, who, clock.GetUtcNow());
        if (result is not { Status: SaveStatus.Saved, File: { } file, Change: { } change })
        {
            return result;
        }
        var row = new SystemRow { Version = file.Version, File = Write(file), History = [RowOf(change)] };
        db.Systems.Add(row);
        await db.SaveChangesAsync();
        return result with { File = FileOf(row) };
    }

    public async Task<SaveResult?> Update(int number, SaveRequest request, string who)
    {
        var row = await db.Systems.SingleOrDefaultAsync(system => system.Number == number);
        if (row is null)
        {
            return null;
        }
        var result = registrar.Save(FileOf(row), number, request, who, clock.GetUtcNow());
        if (result is not { Status: SaveStatus.Saved, File: { } file, Change: { } change })
        {
            return result;
        }
        row.Version = file.Version;
        row.File = Write(file);
        row.History.Add(RowOf(change));
        try
        {
            await db.SaveChangesAsync();
            return result;
        }
        catch (DbUpdateException)
        {
            // Someone else saved between our read and our write.
            var latest = await Find(number);
            if (latest is null || latest.File.Version == request.BasedOn)
            {
                throw;
            }
            return new SaveResult(SaveStatus.Stale, latest.File);
        }
    }

    private static SystemFile FileOf(SystemRow row) =>
        JsonSerializer.Deserialize(row.File, CoreJson.Default.SystemFile)! with { Number = row.Number };

    private static string Write(SystemFile file) => JsonSerializer.Serialize(file, CoreJson.Default.SystemFile);

    private static ChangeRow RowOf(Change change) =>
        new() { Version = change.Version, Change = JsonSerializer.Serialize(change, CoreJson.Default.Change) };

    private static Change ChangeOf(ChangeRow row) =>
        JsonSerializer.Deserialize(row.Change, CoreJson.Default.Change)!;
}
