using System.ComponentModel.DataAnnotations;

namespace ReflectionVector.Api.Dtos;

/// <summary>Отправка заказа (форма «Заказать выступление»): имя, телефон, необязательный комментарий.</summary>
public sealed class SubmitOrderDto
{
    [Required(ErrorMessage = "Укажите имя.")]
    [StringLength(200, MinimumLength = 1)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Укажите телефон.")]
    [StringLength(50)]
    public string Phone { get; set; } = string.Empty;

    [StringLength(2000)]
    public string? Comment { get; set; }

    /// <summary>Скрытое поле-ловушка: настоящий пользователь его не видит и не заполняет.</summary>
    [StringLength(200)]
    public string? Website { get; set; }
}

/// <summary>Отправка обращения: имя, контакт для ответа, текст сообщения.</summary>
public sealed class SubmitMessageDto
{
    [Required(ErrorMessage = "Укажите имя.")]
    [StringLength(200, MinimumLength = 1)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Укажите контакт для ответа.")]
    [StringLength(300, MinimumLength = 3)]
    public string Contact { get; set; } = string.Empty;

    [Required(ErrorMessage = "Введите сообщение.")]
    [StringLength(5000, MinimumLength = 1)]
    public string Body { get; set; } = string.Empty;

    [StringLength(200)]
    public string? Website { get; set; }
}

/// <summary>Ответ на отправку формы: id созданной записи (не содержит персональных данных).</summary>
public sealed record SubmissionResult(int Id);

/// <summary>Запрос входа администратора.</summary>
public sealed class AdminLoginDto
{
    [Required]
    [StringLength(256)]
    public string UserName { get; set; } = string.Empty;

    [Required]
    [StringLength(256)]
    public string Password { get; set; } = string.Empty;
}

/// <summary>Смена статуса заявки/обращения в админке.</summary>
public sealed class UpdateStatusDto
{
    [Required]
    public string Status { get; set; } = string.Empty;
}

/// <summary>Смена пароля администратора: текущий пароль + новый.</summary>
public sealed class ChangePasswordDto
{
    [Required]
    [StringLength(256)]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [StringLength(256, MinimumLength = 8, ErrorMessage = "Новый пароль должен быть не короче 8 символов.")]
    public string NewPassword { get; set; } = string.Empty;
}
