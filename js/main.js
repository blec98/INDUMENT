const yearTarget = document.querySelector("#current-year");

if (yearTarget) {
  yearTarget.textContent = new Date().getFullYear();
}

function cleanRut(value = "") {
  return value.replace(/[.\-\s]/g, "").toUpperCase();
}

function formatRut(value = "") {
  const cleaned = cleanRut(value);

  if (cleaned.length < 2) {
    return cleaned;
  }

  const body = cleaned.slice(0, -1);
  const verifier = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${formattedBody}-${verifier}`;
}

function validateRut(value = "") {
  const cleaned = cleanRut(value);

  if (!/^\d{7,8}[0-9K]$/.test(cleaned)) {
    return false;
  }

  const body = cleaned.slice(0, -1);
  const verifier = cleaned.slice(-1);
  let sum = 0;
  let multiplier = 2;

  for (let index = body.length - 1; index >= 0; index -= 1) {
    sum += Number(body[index]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expectedVerifier =
    remainder === 11 ? "0" : remainder === 10 ? "K" : String(remainder);

  return verifier === expectedVerifier;
}

function cleanPhoneDigits(value = "") {
  return value.replace(/\D/g, "").slice(0, 8);
}

const COMMON_EMAIL_DOMAINS = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "live.cl"
];

const form = document.querySelector("#contact-form");

if (form) {
  const feedback = document.querySelector("#form-feedback");
  const rutInput = document.querySelector("#rut");
  const emailInput = document.querySelector("#correo");
  const emailSuggestions = document.querySelector("#email-suggestions");
  const phoneInput = document.querySelector("#telefono");
  const companyField = document.querySelector("#empresa-field");
  const companyInput = document.querySelector("#nombreEmpresa");
  const submitButton = document.querySelector("#submit-button");

  const getTipoCliente = () =>
    form.querySelector('input[name="tipoCliente"]:checked')?.value || "";

  const setFieldError = (fieldName, message = "") => {
    const target = form.querySelector(`[data-error-for="${fieldName}"]`);
    const field = form.elements[fieldName];

    if (field && "setAttribute" in field) {
      if (message) {
        field.setAttribute("aria-invalid", "true");
      } else {
        field.removeAttribute("aria-invalid");
      }
    }

    if (target) {
      target.textContent = message;
    }
  };

  const clearErrors = () => {
    form.querySelectorAll(".field-error").forEach((errorNode) => {
      errorNode.textContent = "";
    });

    form
      .querySelectorAll("[aria-invalid='true']")
      .forEach((field) => field.removeAttribute("aria-invalid"));
  };

  const updateEmailSuggestions = () => {
    if (!emailInput || !emailSuggestions) {
      return;
    }

    const currentValue = emailInput.value.trim().toLowerCase();
    const atIndex = currentValue.indexOf("@");
    emailSuggestions.replaceChildren();

    if (atIndex <= 0) {
      return;
    }

    const localPart = currentValue.slice(0, atIndex);
    const typedDomain = currentValue.slice(atIndex + 1);

    COMMON_EMAIL_DOMAINS.filter((domain) => domain.startsWith(typedDomain))
      .slice(0, 5)
      .forEach((domain) => {
        const option = document.createElement("option");
        option.value = `${localPart}@${domain}`;
        emailSuggestions.appendChild(option);
      });
  };

  const toggleCompanyField = () => {
    const isCompany = getTipoCliente() === "empresa";

    companyField.classList.toggle("is-required", isCompany);
    companyInput.toggleAttribute("required", isCompany);
  };

  const validateForm = () => {
    const errors = {};
    const formData = new FormData(form);
    const payload = {
      rut: formData.get("rut")?.toString().trim() || "",
      nombreCompleto: formData.get("nombreCompleto")?.toString().trim() || "",
      correo: formData.get("correo")?.toString().trim() || "",
      telefono: cleanPhoneDigits(formData.get("telefono")?.toString().trim() || ""),
      tipoCliente: formData.get("tipoCliente")?.toString() || "",
      nombreEmpresa: formData.get("nombreEmpresa")?.toString().trim() || "",
      tipoSolicitud: formData.get("tipoSolicitud")?.toString() || "",
      recibirNotificaciones: formData.get("recibirNotificaciones") === "on",
      mensaje: formData.get("mensaje")?.toString().trim() || ""
    };

    if (!validateRut(payload.rut)) {
      errors.rut = "Ingresa un RUT válido.";
    }

    if (payload.nombreCompleto.length < 5) {
      errors.nombreCompleto = "Ingresa el nombre completo del cliente.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.correo)) {
      errors.correo = "Ingresa un correo electrónico válido.";
    }

    if (payload.telefono && !/^\d{8}$/.test(payload.telefono)) {
      errors.telefono = "Ingresa 8 números después del prefijo +56 9.";
    }

    if (!["particular", "empresa"].includes(payload.tipoCliente)) {
      errors.tipoCliente = "Selecciona quien realiza la solicitud.";
    }

    if (payload.tipoCliente === "empresa" && payload.nombreEmpresa.length < 2) {
      errors.nombreEmpresa = "Ingresa el nombre de la empresa.";
    }

    if (!["consulta", "cotizacion"].includes(payload.tipoSolicitud)) {
      errors.tipoSolicitud = "Selecciona si se trata de una consulta o cotización.";
    }

    if (payload.mensaje.length < 15) {
      errors.mensaje = "Escribe un comentario de al menos 15 caracteres.";
    }

    return { errors, payload };
  };

  rutInput?.addEventListener("input", () => {
    rutInput.value = formatRut(cleanRut(rutInput.value).slice(0, 9));
  });

  emailInput?.addEventListener("input", updateEmailSuggestions);

  phoneInput?.addEventListener("input", () => {
    phoneInput.value = cleanPhoneDigits(phoneInput.value);
  });

  form.querySelectorAll('input[name="tipoCliente"]').forEach((radio) => {
    radio.addEventListener("change", toggleCompanyField);
  });

  toggleCompanyField();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors();
    feedback.textContent = "";
    feedback.className = "form-feedback";

    const { errors, payload } = validateForm();

    Object.entries(errors).forEach(([fieldName, message]) => {
      setFieldError(fieldName, message);
    });

    if (Object.keys(errors).length > 0) {
      feedback.textContent = "Debes corregir los campos indicados antes de enviar.";
      feedback.classList.add("is-error");
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Enviando...";

    try {
      const response = await fetch("/api/contacto", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.errors) {
          Object.entries(result.errors).forEach(([fieldName, message]) => {
            setFieldError(fieldName, message);
          });
        }

        throw new Error(result.message || "No fue posible enviar la solicitud.");
      }

      form.reset();
      toggleCompanyField();
      feedback.textContent = result.message;
      feedback.classList.add("is-success");
    } catch (error) {
      feedback.textContent = error.message || "Ocurrió un error inesperado.";
      feedback.classList.add("is-error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Enviar solicitud";
    }
  });
}
