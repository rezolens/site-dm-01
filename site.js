(function () {
  // Once per page, also when the builder's Preview adds this script to its canvas.
  if (window.__wbSite) return;
  // scan(): set up what is on the page now. The builder calls it again after drawing Preview.
  window.__wbSite = { scan: function () { scan(); } };
  var doc = document;
  // In the builder's editing mode the page is being edited, not used: buttons stay still.
  var editing = function () { return doc.documentElement.hasAttribute('data-wb-editing'); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchy = window.matchMedia && window.matchMedia('(hover: none)').matches;

  // ---- celebrations: confetti, hearts, fireworks ----
  function burst(kind) {
    if (!kind || kind === 'none' || reduced) return;
    var accent = getComputedStyle(doc.documentElement).getPropertyValue('--accent').trim() || '#5282ff';
    var colors = [accent, '#ffd166', '#06d6a0', '#ef476f', '#4cc9f0', '#ffffff'];
    var layer = doc.createElement('div');
    layer.className = 'wb-fx wb-fx--' + kind;
    layer.setAttribute('aria-hidden', 'true');
    var n = kind === 'hearts' ? 36 : kind === 'fireworks' ? 72 : 110;
    for (var i = 0; i < n; i++) {
      var p = doc.createElement('i');
      var c = colors[i % colors.length];
      if (kind === 'hearts') {
        p.textContent = '❤';
        p.style.color = i % 3 ? accent : '#ff8fab';
        p.style.left = Math.random() * 100 + '%';
        p.style.setProperty('--s', 16 + Math.random() * 26 + 'px');
        p.style.setProperty('--x', Math.random() * 120 - 60 + 'px');
        p.style.animationDelay = Math.random() * 1.2 + 's';
      } else if (kind === 'fireworks') {
        var burstAt = Math.floor(i / 24);
        var a = Math.random() * Math.PI * 2;
        var d = 80 + Math.random() * 140;
        p.style.background = c;
        p.style.setProperty('--ox', [30, 70, 50][burstAt] + '%');
        p.style.setProperty('--oy', [35, 30, 55][burstAt] + '%');
        p.style.setProperty('--dx', Math.cos(a) * d + 'px');
        p.style.setProperty('--dy', Math.sin(a) * d + 'px');
        p.style.animationDelay = burstAt * 0.45 + 's';
      } else {
        p.style.background = c;
        p.style.left = Math.random() * 100 + '%';
        p.style.setProperty('--x', Math.random() * 160 - 80 + 'px');
        p.style.setProperty('--r', Math.random() * 900 - 450 + 'deg');
        p.style.animationDelay = Math.random() * 0.9 + 's';
        p.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
      }
      layer.appendChild(p);
    }
    doc.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 5200);
  }

  // ---- questions: Yes, and a No that runs away, shrinks or ticks Yes instead ----
  function texts(no) { return (no.getAttribute('data-texts') || 'No').split('|'); }
  function nextText(no) {
    var list = texts(no);
    var i = Math.min((+no.getAttribute('data-i') || 0) + 1, list.length - 1);
    no.setAttribute('data-i', i);
    no.textContent = list[i];
  }
  function growYes(box) {
    var yes = box.querySelector('[data-yes]');
    if (!yes) return;
    var s = Math.min(1.6, (+yes.getAttribute('data-s') || 1) + 0.1);
    yes.setAttribute('data-s', s);
    yes.style.transform = 'scale(' + s + ')';
  }
  // Somewhere else in the visible part of the section, clear of the question, the emoji and Yes.
  function dodge(no) {
    var box = no.closest('[data-ask]');
    var was = no.getBoundingClientRect();
    nextText(no); // first: the new words make it wider
    var origin = box.getBoundingClientRect();
    var area = (box.closest('section') || box).getBoundingClientRect();
    var b = no.getBoundingClientRect();
    var avoid = [].slice.call(box.querySelectorAll('[data-yes], h1, h2, p, .wb-ask__emoji, .wb-ask__img')).filter(function (el) {
      return !el.closest('[hidden]');
    }).map(function (el) { return el.getBoundingClientRect(); });
    var pad = 16;
    var left = area.left + pad;
    var right = Math.min(area.right, doc.documentElement.clientWidth) - b.width - pad;
    var top = Math.max(area.top, 0) + pad;
    var bottom = Math.min(area.bottom, window.innerHeight) - b.height - pad;
    var gx = b.left;
    var gy = b.top;
    for (var tries = 0; tries < 40; tries++) {
      gx = left + Math.random() * Math.max(0, right - left);
      gy = top + Math.random() * Math.max(0, bottom - top);
      var hit = avoid.some(function (r) { return gx < r.right + 12 && gx + b.width > r.left - 12 && gy < r.bottom + 12 && gy + b.height > r.top - 12; });
      var near = Math.abs(gx - was.left) < b.width + 24 && Math.abs(gy - was.top) < b.height + 24;
      if (!hit && !near) break;
    }
    no.style.position = 'absolute';
    no.style.left = gx - origin.left + 'px';
    no.style.top = gy - origin.top + 'px';
    no.style.zIndex = 5;
    growYes(box);
  }
  function answer(box) {
    if (box.classList.contains('is-yes')) return;
    box.classList.add('is-yes');
    var q = box.querySelector('[data-question]');
    var done = box.querySelector('[data-done]');
    if (q) q.hidden = true;
    if (done) {
      done.hidden = false;
      done.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
    burst(box.getAttribute('data-effect'));
  }
  function tickYes(box) {
    var yes = box.querySelector('[data-yes]');
    if (yes) yes.classList.add('is-ticked');
    setTimeout(function () { answer(box); }, 700);
  }

  // ---- countdowns and "together for" counters ----
  function pad(n) { return String(n).padStart(2, '0'); }
  function since(from, now) {
    var y = now.getFullYear() - from.getFullYear();
    var anniversary = new Date(from.getTime());
    anniversary.setFullYear(from.getFullYear() + y);
    if (anniversary > now) { y -= 1; anniversary.setFullYear(from.getFullYear() + y); }
    var ms = Math.max(0, now - anniversary);
    return [y, Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60];
  }
  function tick() {
    doc.querySelectorAll('[data-countdown]').forEach(function (el) {
      var ms = Math.max(0, Date.parse(el.getAttribute('data-countdown')) - Date.now()) || 0;
      var v = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
      el.querySelectorAll('strong').forEach(function (s, i) { s.textContent = pad(v[i]); });
      var done = el.parentNode.querySelector('[data-countdown-done]');
      if (!ms && done) { el.hidden = true; done.hidden = false; }
    });
    doc.querySelectorAll('[data-countup]').forEach(function (el) {
      var from = new Date(el.getAttribute('data-countup'));
      if (isNaN(from)) return;
      var v = since(from, new Date());
      el.querySelectorAll('strong').forEach(function (s, i) { s.textContent = i ? pad(v[i]) : String(v[i]); });
    });
  }
  tick();
  setInterval(tick, 1000);

  // ---- coupons: redeemed ones stay redeemed on this device (not in the builder's Preview) ----
  var keep = location.protocol !== 'about:';
  var couponKey = function (c) { return 'wb-coupon:' + location.pathname + ':' + c.getAttribute('data-coupon'); };
  function redeem(c, quiet) {
    c.classList.add('is-redeemed');
    var done = c.querySelector('[data-redeemed]');
    if (done) done.hidden = false;
    if (!quiet) {
      if (keep) try { localStorage.setItem(couponKey(c), '1'); } catch (err) { /* private mode */ }
      burst('confetti');
    }
  }

  // ---- answers: polls, ratings and forms send to Wispbyte (handlers/site-answers-public.js) ----
  // Without data-answers (the builder's Preview) nothing is sent: it shows as if it had been.
  function store(key, value) { if (!keep) return; try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* private mode */ } }
  function stored(key) { if (!keep) return null; try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (err) { return null; } }
  function storeKey(kind, el) { return 'wb-' + kind + ':' + location.pathname + ':' + el.getAttribute('data-key'); }
  function send(el, body) {
    var url = el.getAttribute('data-answers');
    if (!url) return Promise.resolve(null);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error((d && d.error) || 'Couldn’t send that. Try again.');
        return d.tally;
      });
    });
  }
  function totals(el) {
    var url = el.getAttribute('data-answers');
    if (!url) return Promise.resolve(null);
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.tally; }).catch(function () { return null; });
  }

  function pollResults(poll, tally, mine) {
    poll.querySelectorAll('[data-pq]').forEach(function (q) {
      var id = q.getAttribute('data-pq');
      if (!(id in mine)) return;
      q.classList.add('is-voted');
      var opts = q.querySelectorAll('[data-pv]');
      var counts = tally && tally.questions && tally.questions[id] ? tally.questions[id].slice() : [];
      if (!counts.length) { opts.forEach(function () { counts.push(0); }); counts[mine[id]] = 1; }
      var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
      opts.forEach(function (o, i) {
        var pct = Math.round(((counts[i] || 0) * 100) / total);
        o.style.setProperty('--p', pct + '%');
        var label = o.querySelector('.wb-poll__pct');
        if (label) label.textContent = pct + '%';
        o.classList.toggle('is-mine', i === mine[id]);
        o.disabled = true;
      });
    });
    var thanks = poll.querySelector('[data-poll-thanks]');
    var all = poll.querySelectorAll('[data-pq]').length;
    if (thanks && all && poll.querySelectorAll('[data-pq].is-voted').length === all) thanks.hidden = false;
  }
  function ratingShow(box, tally, mine) {
    var avg = box.querySelector('[data-avg]');
    if (avg && tally && tally.count) {
      avg.textContent = (box.getAttribute('data-avg-text') || '{avg} / 5').replace('{avg}', tally.avg).replace('{count}', tally.count);
      avg.hidden = false;
    }
    if (!mine) return;
    box.classList.add('is-rated');
    box.querySelectorAll('[data-star]').forEach(function (st) { st.classList.toggle('is-on', +st.getAttribute('data-star') <= mine); st.disabled = true; });
    var th = box.querySelector('[data-rated]');
    if (th) th.hidden = false;
  }
  function formCount(box, tally) {
    var line = box.querySelector('[data-count-field]');
    if (!line || !tally || !tally.choices) return;
    var c = tally.choices[line.getAttribute('data-count-field')];
    var n = c ? c[0] : 0;
    if (n > 0) { line.textContent = (line.getAttribute('data-count-text') || '{count}').replace('{count}', n); line.hidden = false; }
  }
  function formDone(form, tally) {
    var box = form.parentNode;
    var done = box.querySelector('[data-form-done]');
    form.hidden = true;
    if (done) done.hidden = false;
    formCount(box, tally);
  }
  doc.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    if (editing()) return;
    if (form.reportValidity && !form.reportValidity()) return;
    var fields = {};
    form.querySelectorAll('input, textarea').forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'radio') { if (el.checked) fields[el.name] = el.value; } else fields[el.name] = el.value;
    });
    var err = form.querySelector('[data-form-error]');
    var btn = form.querySelector('[type=submit]');
    if (err) err.hidden = true;
    if (btn) btn.disabled = true;
    send(form, { fields: fields }).then(function (tally) {
      store(storeKey('form', form), 1);
      formDone(form, tally);
      burst(form.getAttribute('data-effect'));
    }).catch(function (x) {
      if (err) { err.textContent = x.message; err.hidden = false; }
    }).then(function () { if (btn) btn.disabled = false; });
  });

  // ---- what is on the page: answers given before, bars and celebrations when seen ----
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (list) {
    list.forEach(function (en) {
      if (!en.isIntersecting) return;
      seen.unobserve(en.target);
      if (en.target.hasAttribute('data-skills')) en.target.classList.add('is-in');
      var c = en.target.getAttribute('data-celebrate');
      if (c) burst(c);
    });
  }, { threshold: 0.35 }) : null;
  function scan() {
    if (keep) doc.querySelectorAll('[data-coupon]').forEach(function (c) {
      try { if (localStorage.getItem(couponKey(c))) redeem(c, true); } catch (err) { /* private mode */ }
    });
    doc.querySelectorAll('[data-poll]').forEach(function (poll) {
      var mine = stored(storeKey('poll', poll));
      if (mine && Object.keys(mine).length) totals(poll).then(function (tl) { pollResults(poll, tl, mine); });
    });
    doc.querySelectorAll('[data-rating]').forEach(function (box) {
      var mine = stored(storeKey('rating', box));
      totals(box).then(function (tl) { ratingShow(box, tl, mine); });
    });
    doc.querySelectorAll('[data-form]').forEach(function (form) {
      if (stored(storeKey('form', form))) formDone(form, null);
      totals(form).then(function (tl) { formCount(form.parentNode, tl); });
    });
    doc.querySelectorAll('[data-skills], [data-celebrate]').forEach(function (el) {
      if (seen) seen.observe(el); else el.classList.add('is-in');
    });
  }
  scan();

  // ---- clicks ----
  doc.addEventListener('click', function (e) {
    if (editing()) return;
    var t = e.target;
    if (!t.closest) return;
    var copy = t.closest('[data-copy]');
    if (copy) {
      if (navigator.clipboard) navigator.clipboard.writeText(copy.getAttribute('data-copy')).catch(function () {});
      var hint = copy.querySelector('span');
      if (hint) { var was = hint.textContent; hint.textContent = 'Copied!'; setTimeout(function () { hint.textContent = was; }, 1600); }
    }
    var burger = t.closest('.wb-burger');
    if (burger) burger.setAttribute('aria-expanded', String(burger.closest('.wb-nav').classList.toggle('is-open')));

    var box = t.closest('[data-ask]');
    if (box) {
      var kind = box.getAttribute('data-ask');
      if (t.closest('[data-yes]')) return kind === 'note' ? tickYes(box) : answer(box);
      var no = t.closest('[data-no]');
      if (no) {
        e.preventDefault();
        if (kind === 'runaway') return dodge(no);
        if (kind === 'note') { no.classList.add('is-nope'); return tickYes(box); }
        var s = (+no.getAttribute('data-s') || 1) * 0.8;
        no.setAttribute('data-s', s);
        no.style.transform = 'scale(' + s + ')';
        nextText(no);
        growYes(box);
        if (s < 0.3) no.hidden = true;
        return undefined;
      }
      if (t.closest('[data-maybe]')) return tickYes(box);
      var choice = t.closest('[data-choice]');
      if (choice) {
        choice.parentNode.querySelectorAll('[data-choice]').forEach(function (b) { b.classList.toggle('is-on', b === choice); });
        var chosen = box.querySelector('[data-chosen]');
        if (chosen) chosen.hidden = false;
        burst('confetti');
      }
      return undefined;
    }

    var pv = t.closest('[data-pv]');
    if (pv) {
      var poll = pv.closest('[data-poll]');
      var pq = pv.closest('[data-pq]');
      if (!poll || pq.classList.contains('is-voted')) return undefined;
      var pkey = storeKey('poll', poll);
      var mine = stored(pkey) || {};
      var qid = pq.getAttribute('data-pq');
      mine[qid] = +pv.getAttribute('data-pv');
      store(pkey, mine);
      var votes = {};
      votes[qid] = mine[qid];
      pq.classList.add('is-voted');
      send(poll, { votes: votes }).then(function (tl) { pollResults(poll, tl, mine); }).catch(function () { pollResults(poll, null, mine); });
      return undefined;
    }
    var star = t.closest('[data-star]');
    if (star) {
      var rbox = star.closest('[data-rating]');
      if (!rbox || rbox.classList.contains('is-rated')) return undefined;
      var stars = +star.getAttribute('data-star');
      store(storeKey('rating', rbox), stars);
      send(rbox, { stars: stars }).then(function (tl) { ratingShow(rbox, tl, stars); }).catch(function () { ratingShow(rbox, null, stars); });
      return undefined;
    }
    var again = t.closest('[data-form-again]');
    if (again) {
      var fbox = again.closest('.wb-form-wrap');
      var form = fbox && fbox.querySelector('[data-form]');
      if (form) { form.reset(); form.hidden = false; again.closest('[data-form-done]').hidden = true; }
      return undefined;
    }
    var pick = t.closest('[data-pick]');
    if (pick) {
      var pk = pick.closest('[data-picker]');
      var deck = pick.getAttribute('data-pick');
      var cards = pk.querySelectorAll('[data-deck="' + deck + '"] li');
      if (!cards.length) return undefined;
      var idx = 0;
      for (var tries = 0; tries < 10; tries++) {
        idx = Math.floor(Math.random() * cards.length);
        if (cards.length < 2 || deck + ':' + idx !== pk.getAttribute('data-last')) break;
      }
      pk.setAttribute('data-last', deck + ':' + idx);
      var card = pk.querySelector('[data-pick-card]');
      card.classList.remove('is-flip');
      void card.offsetWidth;
      card.classList.add('is-flip');
      setTimeout(function () {
        card.querySelector('.wb-picker__text').textContent = cards[idx].textContent;
        var dn = card.querySelector('[data-pick-deck]');
        if (dn) dn.textContent = pick.textContent;
      }, reduced ? 0 : 230);
      return undefined;
    }
    var guess = t.closest('[data-guess]');
    if (guess) {
      var rv = guess.closest('[data-reveal]');
      if (rv.classList.contains('is-solved') || guess.disabled) return undefined;
      var pic = rv.querySelector('.wb-reveal__pic');
      var msg = rv.querySelector('[data-reveal-msg]');
      if (guess.getAttribute('data-guess') === rv.getAttribute('data-correct')) {
        rv.classList.add('is-solved');
        guess.classList.add('is-right');
        pic.style.setProperty('--blur', '0px');
        rv.querySelectorAll('[data-guess]').forEach(function (b) { b.disabled = true; });
        if (msg) msg.hidden = true;
        var rdone = rv.querySelector('[data-done]');
        if (rdone) rdone.hidden = false;
        burst(rv.getAttribute('data-effect'));
      } else {
        guess.disabled = true;
        guess.classList.add('is-wrong');
        var total = rv.querySelectorAll('[data-guess]').length;
        var wrong = rv.querySelectorAll('[data-guess].is-wrong').length;
        var start = +rv.getAttribute('data-blur') || 24;
        pic.style.setProperty('--blur', Math.round(start * (1 - wrong / total)) + 'px');
        if (msg) { msg.textContent = msg.getAttribute('data-wrong-text') || ''; msg.hidden = !msg.textContent; }
      }
      return undefined;
    }

    var redeemBtn = t.closest('[data-redeem]');
    if (redeemBtn) return redeem(redeemBtn.closest('[data-coupon]'));

    var opt = t.closest('[data-opt]');
    if (opt) {
      var q = opt.closest('[data-q]');
      if (q.classList.contains('is-done')) return undefined;
      var right = q.getAttribute('data-correct');
      var ok = opt.getAttribute('data-opt') === right;
      q.classList.add('is-done');
      q.setAttribute('data-ok', ok ? '1' : '0');
      opt.classList.add(ok ? 'is-right' : 'is-wrong');
      var correct = q.querySelector('[data-opt="' + right + '"]');
      if (correct) correct.classList.add('is-right');
      var quiz = q.closest('[data-quiz]');
      var all = quiz.querySelectorAll('[data-q]');
      var answered = quiz.querySelectorAll('[data-q].is-done');
      if (answered.length === all.length) {
        var score = quiz.querySelectorAll('[data-q][data-ok="1"]').length;
        var r = quiz.querySelector('[data-result]');
        var line = r.querySelector('[data-score]');
        line.textContent = (r.getAttribute('data-score-text') || '{score} / {total}').replace('{score}', score).replace('{total}', all.length);
        var msg = r.querySelector('[data-msg]');
        msg.textContent = r.getAttribute(score === all.length ? 'data-perfect' : score * 2 >= all.length ? 'data-good' : 'data-low') || '';
        r.hidden = false;
        r.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
        if (score === all.length) burst('confetti');
      }
      return undefined;
    }

    var candle = t.closest('[data-candle]');
    if (candle) {
      candle.classList.add('is-out');
      var cake = candle.closest('[data-cake]');
      if (!cake.querySelector('[data-candle]:not(.is-out)') && !cake.classList.contains('is-done')) {
        cake.classList.add('is-done');
        var cakeDone = cake.querySelector('[data-done]');
        if (cakeDone) cakeDone.hidden = false;
        burst(cake.getAttribute('data-effect'));
      }
    }
    return undefined;
  });

  // Stars light up to where the pointer is.
  doc.addEventListener('pointerover', function (e) {
    if (editing() || !e.target.closest) return;
    var st = e.target.closest('[data-star]');
    var box = e.target.closest('[data-rating]');
    if (!box || box.classList.contains('is-rated')) return;
    var n = st ? +st.getAttribute('data-star') : 0;
    box.querySelectorAll('[data-star]').forEach(function (b) { b.classList.toggle('is-hover', +b.getAttribute('data-star') <= n); });
  });
  doc.addEventListener('pointerout', function (e) {
    var box = e.target.closest && e.target.closest('[data-rating]');
    if (box && !box.contains(e.relatedTarget)) box.querySelectorAll('[data-star]').forEach(function (b) { b.classList.remove('is-hover'); });
  });

  // A runaway No: it moves when the pointer gets near, or the moment a finger touches it.
  doc.addEventListener('pointerover', function (e) {
    if (editing() || touchy || e.pointerType === 'touch' || !e.target.closest) return;
    var no = e.target.closest('[data-ask="runaway"] [data-no]');
    if (no) dodge(no);
  });
  doc.addEventListener('pointerdown', function (e) {
    if (editing() || !e.target.closest) return;
    var no = e.target.closest('[data-ask="runaway"] [data-no]');
    if (no) { e.preventDefault(); dodge(no); }
  });

  // ---- entrance animations ----
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    doc.querySelectorAll('.wb-anim').forEach(function (el) { io.observe(el); });
  } else {
    doc.querySelectorAll('.wb-anim').forEach(function (el) { el.classList.add('is-in'); });
  }

  // ---- live counts: shown only when a real number comes back ----
  function live(selector, url, text) {
    doc.querySelectorAll(selector).forEach(function (el) {
      fetch(url(el)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var line = d && text(d);
        if (!line) return;
        el.querySelector('span').textContent = line;
        el.hidden = false;
      }).catch(function () {});
    });
  }
  live('[data-discord-invite]', function (el) { return 'https://discord.com/api/v10/invites/' + encodeURIComponent(el.getAttribute('data-discord-invite')) + '?with_counts=true'; },
    function (d) { return d.approximate_presence_count ? d.approximate_presence_count.toLocaleString() + ' members online' : ''; });
})();
