namespace RewardStar.Api.Services;

public record JwtSettings
{
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int ExpiryInMinutes { get; set; }
}

public static class JwtSettingsFactory
{
    public static JwtSettings CreateFromEnvironment() => new()
    {
        Key = Environment.GetEnvironmentVariable("JWT_KEY") ?? string.Empty,
        Issuer = Environment.GetEnvironmentVariable("JWT_ISSUER") ?? string.Empty,
        Audience = Environment.GetEnvironmentVariable("JWT_AUDIENCE") ?? string.Empty,
        ExpiryInMinutes = int.Parse(Environment.GetEnvironmentVariable("JWT_EXPIRE_IN_MINUTES") ?? "60")
    };
}
