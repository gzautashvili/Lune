using FluentValidation.Results;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Domain.Results;

namespace LUNE_API.Extensions;

public static class ResultExtensions
{
    extension(ControllerBase controller)
    {
        public ActionResult ToOk<T>(Result<T> result)
            => result.IsSuccess ? controller.Ok(result.Value) : controller.ToProblem(result.Error!);

        public ActionResult ToNoContent(Result result)
            => result.IsSuccess ? controller.NoContent() : controller.ToProblem(result.Error!);

        public ActionResult ToCreated<T>(Result<T> result)
            => result.IsSuccess ? controller.StatusCode(StatusCodes.Status201Created, result.Value) : controller.ToProblem(result.Error!);

        public ActionResult ToValidationProblem(ValidationResult result)
        {
            foreach (var error in result.Errors)
                controller.ModelState.AddModelError(error.PropertyName, error.ErrorMessage);

            return controller.ValidationProblem(controller.ModelState);
        }

        private ObjectResult ToProblem(Error error)
        {
            var statusCode = error.Type switch
            {
                ErrorType.NotFound => StatusCodes.Status404NotFound,
                ErrorType.Validation => StatusCodes.Status400BadRequest,
                ErrorType.Conflict => StatusCodes.Status409Conflict,
                ErrorType.Unauthorized => StatusCodes.Status401Unauthorized,
                ErrorType.Forbidden => StatusCodes.Status403Forbidden,
                _ => StatusCodes.Status500InternalServerError
            };

            return controller.Problem(detail: error.Message, statusCode: statusCode);
        }
    }
}
