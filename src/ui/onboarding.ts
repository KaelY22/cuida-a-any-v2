import { getState, setOnboarded } from '../core/state';
import { STATS } from '../content/stats';

const SLIDES = [
  {
    title: 'Cuida a Any',
    text: 'Mantén sus seis barras lo más llenas que puedas. Si una baja mucho, Any se pondrá triste o enferma.',
    stats: true,
  },
  {
    title: 'Muévete por la casa',
    text: 'Cambia de cuarto con las flechas o A / D. En la cocina abre la nevera para darle de comer; en la habitación está su cama; en el baño, el jabón y la regadera.',
    stats: false,
  },
  {
    title: 'Juega con ella',
    text: 'Arrastra la comida hasta su boca, pasa el jabón sobre ella y acaríciala deslizando el dedo o el mouse. En la ducha, sostén la regadera sobre Any para quitarle las burbujas.',
    stats: false,
  },
];

export function mountOnboarding(): void {
  if (getState().onboarded) return;
  const app = document.getElementById('app');
  if (!app) return;

  const root = document.createElement('div');
  root.className = 'onboarding';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Cómo jugar');

  const card = document.createElement('div');
  card.className = 'onboarding__card';

  const slides = document.createElement('div');
  slides.className = 'onboarding__slides';

  const dots = document.createElement('div');
  dots.className = 'onboarding__dots';

  const slideNodes = SLIDES.map((slide, index) => {
    const node = document.createElement('section');
    node.className = 'onboarding__slide';
    node.hidden = index !== 0;
    const title = document.createElement('h2');
    title.className = 'onboarding__title';
    title.textContent = slide.title;
    const text = document.createElement('p');
    text.className = 'onboarding__text';
    text.textContent = slide.text;
    node.append(title, text);
    if (slide.stats) {
      const stats = document.createElement('div');
      stats.className = 'onboarding__stats';
      for (const stat of STATS) {
        const chip = document.createElement('span');
        chip.className = 'onboarding__stat';
        chip.style.setProperty('--stat', stat.color);
        const icon = document.createElement('span');
        icon.className = 'onboarding__stat-icon';
        icon.innerHTML = stat.icon;
        const name = document.createElement('span');
        name.className = 'onboarding__stat-name';
        name.textContent = stat.name;
        chip.append(icon, name);
        stats.append(chip);
      }
      node.append(stats);
    }
    slides.append(node);
    return node;
  });

  const dotNodes = SLIDES.map(() => {
    const dot = document.createElement('span');
    dot.className = 'onboarding__dot';
    dots.append(dot);
    return dot;
  });

  const footer = document.createElement('div');
  footer.className = 'onboarding__footer';

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'onboarding__skip';
  skip.textContent = 'Saltar';

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'onboarding__next';

  footer.append(skip, next);

  let index = 0;
  const paint = (): void => {
    slideNodes.forEach((node, i) => {
      node.hidden = i !== index;
    });
    dotNodes.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
    });
    next.textContent = index === SLIDES.length - 1 ? 'Empezar' : 'Siguiente';
    skip.hidden = index === SLIDES.length - 1;
  };

  const finish = (): void => {
    setOnboarded();
    root.classList.add('is-leaving');
    window.setTimeout(() => root.remove(), 260);
  };

  next.addEventListener('click', () => {
    if (index === SLIDES.length - 1) {
      finish();
      return;
    }
    index += 1;
    paint();
  });

  skip.addEventListener('click', finish);

  card.append(slides, dots, footer);
  root.append(card);
  app.append(root);
  paint();
}
