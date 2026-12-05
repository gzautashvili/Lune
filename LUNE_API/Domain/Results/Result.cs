namespace LUNE_API.Domain.Results;

public class Result
{
    public Error? Error { get; }
    public bool IsSuccess => Error is null;

    protected Result(Error? error) => Error = error;

    public static Result Success() => new(null);

    public static implicit operator Result(Error error) => new(error);
}

public sealed class Result<T> : Result
{
    public T? Value { get; }

    private Result(T value) : base(null) => Value = value;

    private Result(Error error) : base(error)
    {
    }

    public static implicit operator Result<T>(T value) => new(value);
    public static implicit operator Result<T>(Error error) => new(error);
}