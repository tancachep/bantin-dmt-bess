const chips = document.querySelectorAll('.chips button');
chips.forEach((b) => b.addEventListener('click', () => {
  const f = b.dataset.f;
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
  let shown = 0;
  document.querySelectorAll('.day').forEach((day) => {
    let n = 0;
    day.querySelectorAll('.card').forEach((card) => {
      card.hidden = f !== 'all' && card.dataset.topic !== f;
      if (!card.hidden) n++;
    });
    day.hidden = f !== 'all' && n === 0;
    shown += n;
  });
  document.querySelector('.empty').hidden = f === 'all' || shown > 0;
}));
