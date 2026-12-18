/**
 * Form handling for every `.w-form` form (contact, booking, search, newsletter).
 *
 * Sends the form to the endpoint set in src/config/config.json (`forms.endpoint`, rendered as
 * <body data-form-endpoint>), e.g. a Formspree/Basin/Getform URL. Without an endpoint the form
 * shows its success message (demo mode). The success/error states are the template's own
 * `.w-form-done` / `.w-form-fail` blocks, toggled exactly like the original runtime did.
 */
(function () {
  var endpoint = document.body.getAttribute('data-form-endpoint') || '';

  function setState(form, wrap, ok) {
    var done = wrap.querySelector('.w-form-done');
    var fail = wrap.querySelector('.w-form-fail');
    // forms without a success block (e.g. the 401 password form) stay visible
    form.style.display = ok && done ? 'none' : '';
    if (done) done.style.display = ok ? 'block' : 'none';
    if (fail) fail.style.display = ok ? 'none' : 'block';
    var focus = ok ? done : fail;
    if (focus) {
      if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1');
      focus.focus();
    }
  }

  // Capture phase: runs before the interactions runtime's own form handler and replaces it.
  document.addEventListener(
    'submit',
    function (event) {
      var form = event.target;
      var wrap = form && form.closest ? form.closest('.w-form') : null;
      if (!wrap) return;
      event.preventDefault();
      event.stopPropagation();

      var button = form.querySelector('[type="submit"][data-wait]');
      var label = button ? button.value : '';
      if (button) button.value = button.getAttribute('data-wait');
      var finish = function (ok) {
        if (button) button.value = label;
        setState(form, wrap, ok);
        if (ok) form.reset();
      };

      if (!endpoint) {
        finish(true);
        return;
      }
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          finish(res.ok);
        })
        .catch(function () {
          finish(false);
        });
    },
    true,
  );
})();
