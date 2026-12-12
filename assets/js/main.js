(() => {
  "use strict";

  function initializeCarousel(carousel) {
    const track = carousel.querySelector('[data-carousel-track]');
    const slides = [...track.querySelectorAll('[data-carousel-slide]')];
    const previous = carousel.querySelector('[data-carousel-prev]');
    const next = carousel.querySelector('[data-carousel-next]');
    const status = carousel.querySelector('[data-carousel-status]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let positions = [];
    let requestedIndex = null;
    let scrollTimer;

    function closestIndex() {
      return positions.reduce((best, position, index) => {
        return Math.abs(position - track.scrollLeft) < Math.abs(positions[best] - track.scrollLeft)
          ? index
          : best;
      }, 0);
    }

    function renderPosition() {
      const index = closestIndex();
      const controlIndex = requestedIndex ?? index;
      const atStart = controlIndex === 0;
      const atEnd = controlIndex === positions.length - 1;
      const focusTarget = atStart && previous.matches(':focus-visible')
        ? (atEnd ? track : next)
        : atEnd && next.matches(':focus-visible')
          ? (atStart ? track : previous)
          : null;
      previous.disabled = atStart;
      next.disabled = atEnd;
      // Keep keyboard focus in the carousel when its current control becomes disabled.
      focusTarget?.focus({ preventScroll: true });
      const message = `Позиция ${index + 1} из ${positions.length}`;
      if (status.textContent !== message) {
        status.textContent = message;
      }
    }

    function measurePositions() {
      const firstLeft = slides[0].getBoundingClientRect().left;
      const maximum = Math.max(0, track.scrollWidth - track.clientWidth);
      positions = [0];
      for (const slide of slides.slice(1)) {
        const position = Math.min(maximum, slide.getBoundingClientRect().left - firstLeft);
        if (position - positions.at(-1) > 1) {
          positions.push(position);
        }
      }
      requestedIndex = null;
      renderPosition();
    }

    function settlePosition() {
      window.clearTimeout(scrollTimer);
      requestedIndex = null;
      renderPosition();
    }

    function moveTo(index) {
      requestedIndex = Math.max(0, Math.min(positions.length - 1, index));
      track.scrollTo({
        left: positions[requestedIndex],
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
      renderPosition();
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(settlePosition, 250);
    }

    function moveBy(step) {
      moveTo((requestedIndex ?? closestIndex()) + step);
    }

    previous.addEventListener('click', () => moveBy(-1));
    next.addEventListener('click', () => moveBy(1));
    track.addEventListener('pointerdown', settlePosition);
    track.addEventListener('scroll', () => {
      if (requestedIndex === null) {
        renderPosition();
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(settlePosition, 110);
    }, { passive: true });

    track.addEventListener('keydown', (event) => {
      if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      switch (event.key) {
        case 'ArrowLeft':
          moveBy(-1);
          break;
        case 'ArrowRight':
          moveBy(1);
          break;
        case 'Home':
          moveTo(0);
          break;
        case 'End':
          moveTo(positions.length - 1);
          break;
        default:
          return;
      }
      event.preventDefault();
    });

    measurePositions();
    new ResizeObserver(measurePositions).observe(track);
  }

  function readPhone(value) {
    const text = value.trimStart();
    const digits = text.replace(/\D/g, '');
    const explicitCountry = text.startsWith('+');
    if (digits === '') {
      return { kind: 'empty', digits, prefix: explicitCountry ? '+' : '' };
    }
    if (explicitCountry && !digits.startsWith('7')) {
      return { kind: 'international', digits, prefix: '+' };
    }

    // When eleven digits arrive together, an initial 8 or 7 is the Russian prefix.
    // A ten-digit number without "+" is also accepted as a local Russian number.
    const hasPrefix = explicitCountry || (
      /^[78]/.test(digits) && (digits.length === 1 || digits.length >= 11)
    );
    return {
      kind: 'russian',
      digits: hasPrefix ? digits.slice(1) : digits,
      prefix: '+7',
      hasPrefix,
    };
  }

  function formatPhone(phone) {
    const { kind, digits, prefix } = phone;
    if (kind !== 'russian' || digits === '') {
      return prefix + digits;
    }
    let formatted = `+7 (${digits.slice(0, 3)}`;
    if (digits.length >= 3) {
      formatted += ')';
    }
    if (digits.length > 3) {
      formatted += ` ${digits.slice(3, 6)}`;
    }
    if (digits.length > 6) {
      formatted += `-${digits.slice(6, 8)}`;
    }
    if (digits.length > 8) {
      formatted += `-${digits.slice(8, 10)}`;
    }
    if (digits.length > 10) {
      formatted += ` ${digits.slice(10)}`;
    }
    return formatted;
  }

  function countDigits(value) {
    return value.replace(/\D/g, '').length;
  }

  function positionAfterDigits(value, digits, minimum = 0) {
    if (digits === 0) {
      return minimum;
    }
    for (let index = 0; index < value.length; index += 1) {
      if (/\d/.test(value[index])) {
        digits -= 1;
      }
      if (digits === 0) {
        return index + 1;
      }
    }
    return value.length;
  }

  function normalizePhoneInput(input) {
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;
    const phone = readPhone(raw);
    const formatted = formatPhone(phone);
    if (formatted === raw) {
      return;
    }
    input.value = formatted;
    if (caret === raw.length) {
      input.setSelectionRange(formatted.length, formatted.length);
      return;
    }
    const rawDigits = countDigits(raw.slice(0, caret));
    const digitShift = phone.kind === 'russian' && !phone.hasPrefix ? 1 : 0;
    const position = positionAfterDigits(formatted, rawDigits + digitShift, caret > 0 ? 1 : 0);
    input.setSelectionRange(position, position);
  }

  function deleteAdjacentPhoneDigit(event) {
    const backwards = event.inputType === 'deleteContentBackward';
    if (!event.cancelable || (!backwards && event.inputType !== 'deleteContentForward')) {
      return;
    }
    const input = event.currentTarget;
    const caret = input.selectionStart;
    if (caret === null || caret !== input.selectionEnd || !input.value.startsWith('+7 (')) {
      return;
    }
    const position = backwards ? caret - 1 : caret;
    if (position < 2 || position >= input.value.length || /\d/.test(input.value[position])) {
      return;
    }
    const direction = backwards ? -1 : 1;
    let digitPosition = position;
    while (digitPosition >= 2 && digitPosition < input.value.length && !/\d/.test(input.value[digitPosition])) {
      digitPosition += direction;
    }
    if (digitPosition < 2 || digitPosition >= input.value.length) {
      return;
    }
    event.preventDefault();
    input.setRangeText('', digitPosition, digitPosition + 1, 'start');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function getFieldError(field) {
    const value = field.value.trim();
    if (field.type === 'tel') {
      const phone = readPhone(value);
      if (phone.digits === '') {
        return 'Укажите телефон.';
      }
      if (phone.kind === 'russian' && phone.digits.length !== 10) {
        return 'После +7 укажите 10 цифр российского номера.';
      }
      if (phone.kind === 'international' && !/^[1-9]\d{6,14}$/.test(phone.digits)) {
        return 'Укажите международный номер с кодом страны и 7–15 цифрами.';
      }
      return '';
    }
    if (field.required && !value) {
      const messages = {
        customerName: 'Укажите ваше имя.',
        model: 'Укажите модель автомобиля.',
        description: 'Опишите проект.',
      };
      return messages[field.id] ?? 'Заполните это поле.';
    }
    if (field.id === 'year' && value && !/^\d{4}$/.test(value)) {
      return 'Укажите год четырьмя цифрами или оставьте поле пустым.';
    }
    return '';
  }

  function initializeForm(form) {
    const fields = [...form.querySelectorAll('input, textarea')];
    const phone = form.querySelector('input[type="tel"]');
    const checkButton = form.querySelector('[data-form-check]');
    const status = form.querySelector('[data-form-status]');
    const reviewedFields = new WeakSet();

    function validateField(field) {
      const error = form.querySelector(`[data-error-for="${field.id}"]`);
      const message = getFieldError(field);
      if (message) {
        field.setAttribute('aria-invalid', 'true');
      } else {
        field.removeAttribute('aria-invalid');
      }
      error.textContent = message;
      error.hidden = !message;
      return !message;
    }

    function validateForm() {
      let firstInvalid;
      for (const field of fields) {
        reviewedFields.add(field);
        if (!validateField(field) && !firstInvalid) {
          firstInvalid = field;
        }
      }
      if (firstInvalid) {
        status.textContent = 'Проверьте поля с отмеченными ошибками.';
        firstInvalid.focus();
      } else {
        status.textContent = 'Поля заполнены корректно. Данные не отправлены.';
      }
    }

    phone.addEventListener('beforeinput', deleteAdjacentPhoneDigit);
    phone.addEventListener('input', (event) => {
      if (!event.isComposing) {
        normalizePhoneInput(phone);
      }
    });
    phone.addEventListener('compositionend', () => normalizePhoneInput(phone));
    for (const field of fields) {
      field.addEventListener('input', () => {
        status.textContent = '';
        if (reviewedFields.has(field)) {
          validateField(field);
        }
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      validateForm();
    });
    form.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.isComposing) {
        event.preventDefault();
        validateForm();
      }
    });
    checkButton.addEventListener('click', validateForm);
    checkButton.disabled = false;
  }

  document.querySelectorAll('[data-carousel]').forEach(initializeCarousel);
  document.querySelectorAll('[data-contact-form]').forEach(initializeForm);
})();
