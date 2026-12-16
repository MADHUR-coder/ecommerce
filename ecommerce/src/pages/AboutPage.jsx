import { Link } from 'react-router-dom';

const values = [
  ['Thoughtful curation', 'We bring a considered mix of useful, expressive pieces together in one place.'],
  ['Everyday quality', 'We value products chosen to fit naturally into the rhythms of daily life.'],
  ['A clear experience', 'We aim to make browsing and choosing feel simple, welcoming, and straightforward.']
];

export default function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero container">
        <div className="about-hero-copy">
          <p className="eyebrow">A LITTLE ABOUT AURA</p>
          <h1>Good things for the everyday.</h1>
          <p>Aura is a curated online store bringing together electronics, fashion, home, and more—so finding something that fits your life feels effortless.</p>
        </div>
        <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=85" alt="A calm, thoughtfully arranged retail space" />
      </section>
      <section className="about-story container">
        <div>
          <p className="eyebrow">OUR STORY</p>
          <h2>One considered place to discover more.</h2>
        </div>
        <p>Aura was shaped around a simple idea: everyday shopping can feel more considered. We bring a range of categories together in a welcoming space, making it easier to explore, compare, and find pieces for your own routine. Our collection is here to inspire discovery, without making the experience feel complicated.</p>
      </section>
      <section className="about-mission">
        <div className="container about-mission-inner">
          <p className="eyebrow">OUR MISSION</p>
          <h2>Make discovering the things you need feel simple, useful, and a little more inspiring.</h2>
        </div>
      </section>
      <section className="about-values container">
        <div className="section-header"><p className="eyebrow">WHAT GUIDES US</p><h2>Our values</h2></div>
        <div className="values-grid">{values.map(([title, copy], index) => <article className="value-card" key={title}><span className="value-number">0{index + 1}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
        <Link to="/products" className="btn btn-primary">Explore the collection</Link>
      </section>
    </main>
  );
}
