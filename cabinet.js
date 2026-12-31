(() => {
  const cabinet = document.querySelector('.cabinet');
  const prizes = [...cabinet.querySelectorAll('.prize')];
  const goal = document.querySelector('#goal');
  const figure = goal.querySelector('img');
  const title = goal.querySelector('h2');
  const plan = goal.querySelector('p');
  let selected = 0;

  // Close only after the entire cabinet leaves the viewport, not between shelves.
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) cabinet.classList.remove('lit');
    else if (entry.intersectionRatio >= .25) cabinet.classList.add('lit');
  }, { threshold: [0, .25] });
  observer.observe(cabinet);
  cabinet.addEventListener('focusin', () => cabinet.classList.add('lit'));

  function display(index) {
    selected = (index + prizes.length) % prizes.length;
    const prize = prizes[selected];
    const [name, action] = prize.querySelectorAll('span');
    figure.src = prize.querySelector('img').src;
    title.textContent = name.textContent;
    plan.textContent = action.textContent;
    if (!goal.open) goal.showModal();
    if (reduced.matches) return;
    figure.getAnimations().forEach(animation => animation.cancel());
    figure.animate([
      { transform: 'perspective(600px) translateY(15px) rotateY(-52deg)', opacity: .3 },
      { transform: 'perspective(600px) rotateY(12deg)', offset: .6 },
      { transform: 'perspective(600px) rotateY(0deg)', opacity: 1 }
    ], { duration: 550, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }

  prizes.forEach((prize, index) => prize.addEventListener('click', () => display(index)));
  const move = direction => display(selected + direction);
  bindArrows(goal, move);
  bindSwipe(goal.querySelector('.trophy-view'), move);
  goal.querySelector('.close').addEventListener('click', () => goal.close());
  goal.addEventListener('click', event => {
    if (event.target === goal) goal.close();
  });
})();
