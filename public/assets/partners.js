/* Become a partner page: shows the current fee and sends the application */
(function () {
  fetch('/api/public/programme', { headers: { 'X-Requested-With': 'tvc' } }).then(function (r) { return r.json(); })
    .then(function (d) { if (d && d.partner_commission_aed) document.getElementById('fee').textContent = 'AED ' + Math.round(d.partner_commission_aed).toLocaleString('en-AE'); })
    .catch(function () {});
  var f = document.getElementById('pform'), msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]');
  f.addEventListener('submit', function (e) {
    e.preventDefault(); msg.className = 'msg';
    var need = ['company_name', 'contact_name', 'email', 'phone'];
    for (var i = 0; i < need.length; i++) { if (!f[need[i]].value.trim()) { msg.textContent = 'Please fill in ' + f[need[i]].closest('label').firstChild.textContent.trim().toLowerCase() + '.'; f[need[i]].focus(); return; } }
    if (!f.agree.checked) { msg.textContent = 'Please tick the box to agree to be contacted.'; return; }
    var data = { company_name: f.company_name.value.trim(), contact_name: f.contact_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
      partner_type: f.partner_type.value, emirate: f.emirate.value, website: f.website.value.trim(), how_they_refer: f.how_they_refer.value.trim(), hp: f.hp.value };
    btn.disabled = true; msg.textContent = 'Sending…';
    fetch('/api/public/partner-applications', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'tvc' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (x.ok) { f.reset(); msg.className = 'msg ok'; msg.textContent = 'Thank you! We have your application and will contact you within two working days.'; }
        else msg.textContent = x.j.error || 'Something went wrong. Please try again.';
      })
      .catch(function () { msg.textContent = 'Could not send. Please WhatsApp us on +971 56 701 9408.'; })
      .then(function () { btn.disabled = false; });
  });
})();
