/* === AÑO ACTUAL EN EL FOOTER === */
const yearTarget = document.querySelector("#current-year");

if (yearTarget) {
  yearTarget.textContent = new Date().getFullYear();
}

/* === UTILIDADES DE RUT === */

function cleanRut(value = "") {
  return value.replace(/[.\-\s]/g, "").toUpperCase();
}

function sanitizeRutInput(value = "") {
  const cleaned = cleanRut(value).replace(/[^0-9K]/g, "");
  let body = "";
  let verifier = "";

  for (const char of cleaned) {
    if (/\d/.test(char)) {
      if (body.length < 8) {
        body += char;
      } else if (!verifier) {
        verifier = char;
      }
    }

    if (char === "K" && body.length >= 7 && !verifier) {
      verifier = char;
    }
  }

  return `${body}${verifier}`.slice(0, 9);
}

function formatRut(value = "") {
  const cleaned = sanitizeRutInput(value);

  if (cleaned.length < 2) {
    return cleaned;
  }

  const body = cleaned.slice(0, -1);
  const verifier = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${formattedBody}-${verifier}`;
}

/* Valida RUT chileno usando el algoritmo módulo 11 */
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

/* Elimina todo lo que no sea dígito y limita a 8 caracteres */
function cleanPhoneDigits(value = "") {
  return value.replace(/\D/g, "").slice(0, 8);
}

function formatNameCapitalization(value = "") {
  return value.replace(/\S+/g, (word) => {
    const firstChar = word.charAt(0).toUpperCase();
    const rest = word.slice(1).toLowerCase();

    return `${firstChar}${rest}`;
  });
}

/* === DOMINIOS FRECUENTES PARA AUTOCOMPLETADO DE CORREO === */
const COMMON_EMAIL_DOMAINS = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "live.cl"
];

/* === FORMULARIO DE CONTACTO === */
const form = document.querySelector("#contact-form");

if (form) {
  const feedback = document.querySelector("#form-feedback");
  const rutInput = document.querySelector("#rut");
  const fullNameInput = document.querySelector("#nombreCompleto");
  const emailInput = document.querySelector("#correo");
  const emailSuggestions = document.querySelector("#email-suggestions");
  const phoneInput = document.querySelector("#telefono");
  const phoneCounter = document.querySelector("#phone-counter");
  const companyField = document.querySelector("#empresa-field");
  const companyInput = document.querySelector("#nombreEmpresa");
  const policiesInput = document.querySelector("#aceptaPoliticas");
  const submitButton = document.querySelector("#submit-button");

  const getTipoCliente = () =>
    form.querySelector('input[name="tipoCliente"]:checked')?.value || "";

  /* Muestra u oculta el mensaje de error bajo cada campo */
  const setFieldError = (fieldName, message = "") => {
    const target = form.querySelector(`[data-error-for="${fieldName}"]`);
    const field = form.elements[fieldName];

    if (field && "setAttribute" in field) {
      if (message) {
        field.setAttribute("aria-invalid", "true");
        field.classList.remove("is-valid");
      } else {
        field.removeAttribute("aria-invalid");
      }
    }

    if (target) {
      target.textContent = message;
    }
  };

  /* Muestra confirmación verde bajo el campo RUT cuando es válido */
  const setRutSuccess = (isValid) => {
    rutInput.classList.toggle("is-valid", isValid);
    let successEl = rutInput.parentElement.querySelector(".field-success");
    if (!successEl) {
      successEl = document.createElement("span");
      successEl.className = "field-success";
      rutInput.parentElement.appendChild(successEl);
    }
    successEl.textContent = isValid ? "RUT válido." : "";
  };

  /* Limpia todos los errores del formulario */
  const clearErrors = () => {
    form.querySelectorAll(".field-error").forEach((errorNode) => {
      errorNode.textContent = "";
    });

    form
      .querySelectorAll("[aria-invalid='true']")
      .forEach((field) => field.removeAttribute("aria-invalid"));
  };

  /* Genera sugerencias de dominio mientras el usuario escribe su correo */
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

  /* Muestra u oculta el campo de empresa según el tipo de cliente seleccionado */
  const toggleCompanyField = () => {
    const isCompany = getTipoCliente() === "empresa";

    companyField.hidden = !isCompany;
    companyField.classList.toggle("is-required", isCompany);
    companyInput.toggleAttribute("required", isCompany);

    if (!isCompany) {
      companyInput.value = "";
      setFieldError("nombreEmpresa", "");
    }
  };

  /* Valida todos los campos y retorna los errores encontrados junto al payload */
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
      aceptaPoliticas: formData.get("aceptaPoliticas") === "on",
      mensaje: formData.get("mensaje")?.toString().trim() || ""
    };

    if (!validateRut(payload.rut)) {
      errors.rut = "Ingresa un RUT válido.";
    }

    if (payload.nombreCompleto.length < 5) {
      errors.nombreCompleto = "Ingresa tu nombre completo.";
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

    if (!payload.aceptaPoliticas) {
      errors.aceptaPoliticas = "Debes aceptar la Política de Privacidad.";
    }

    if (payload.mensaje.length < 15) {
      errors.mensaje = "Escribe un comentario de \nal menos 15 caracteres.";
    }

    return { errors, payload };
  };

  /* === EVENTOS === */

  /* Formatea el RUT automáticamente y muestra feedback verde si es válido */
  rutInput?.addEventListener("input", () => {
    rutInput.value = formatRut(rutInput.value);
    const isValid = validateRut(rutInput.value);
    setRutSuccess(isValid);
    if (isValid) setFieldError("rut", "");
  });

  fullNameInput?.addEventListener("input", () => {
    fullNameInput.value = formatNameCapitalization(fullNameInput.value);
  });

  emailInput?.addEventListener("input", updateEmailSuggestions);

  /* Permite solo dígitos en el campo de teléfono */
  const updatePhoneCounter = () => {
    if (!phoneInput || !phoneCounter) {
      return;
    }

    const digits = cleanPhoneDigits(phoneInput.value);
    const remaining = Math.max(0, 8 - digits.length);

    phoneInput.value = digits;
    phoneCounter.hidden = digits.length === 0;

    if (digits.length === 0) {
      phoneCounter.classList.remove("is-complete");
      return;
    }

    phoneCounter.textContent =
      remaining === 0 ? "Número completo" : `Faltan ${remaining} dígitos`;
    phoneCounter.classList.toggle("is-complete", remaining === 0);
  };

  phoneInput?.addEventListener("input", () => {
    updatePhoneCounter();
  });

  policiesInput?.addEventListener("change", () => {
    if (policiesInput.checked) {
      setFieldError("aceptaPoliticas", "");
    }
  });

  /* Contador de caracteres en el textarea del mensaje */
  const mensajeInput = form.querySelector("#mensaje");
  if (mensajeInput) {
    const MAX_CHARS = 500;
    const counter = document.createElement("span");
    counter.className = "char-counter";
    counter.textContent = `0/${MAX_CHARS}`;
    mensajeInput.parentElement.appendChild(counter);

    mensajeInput.addEventListener("input", () => {
      const len = mensajeInput.value.length;
      counter.textContent = `${len}/${MAX_CHARS}`;
      counter.classList.toggle("is-warning", len >= MAX_CHARS - 50);
      if (len > MAX_CHARS) mensajeInput.value = mensajeInput.value.slice(0, MAX_CHARS);
    });
  }

  form.querySelectorAll('input[name="tipoCliente"]').forEach((radio) => {
    radio.addEventListener("change", toggleCompanyField);
  });

  toggleCompanyField();
  updatePhoneCounter();

  /* === ENVÍO DEL FORMULARIO === */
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
      updatePhoneCounter();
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
/* === MENÚ HAMBURGUESA (mobile) === */
const navToggle = document.querySelector(".nav-toggle");
const mainNav = document.querySelector(".main-nav");

if (navToggle && mainNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  /* Cierra el menú al hacer clic en un enlace */
  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}
