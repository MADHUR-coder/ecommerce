import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../data/catalog';

const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Beauty', 'Sports', 'Accessories'];

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || 'All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    setSearch(params.get('search') || '');
    setCategory(params.get('category') || 'All');
  }, [params]);

  const products = useMemo(() => {
    let list = [...getProducts()];
    if (search) list = list.filter(product => `${product.name} ${product.description}`.toLowerCase().includes(search.toLowerCase()));
    if (category !== 'All') list = list.filter(product => product.category === category);
    if (minPrice) list = list.filter(product => product.price >= Number(minPrice));
    if (maxPrice) list = list.filter(product => product.price <= Number(maxPrice));
    if (sort === 'price-low') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list.sort((a, b) => b.price - a.price);
    if (sort === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'featured') list.sort((a, b) => a.id - b.id);
    return list;
  }, [search, category, minPrice, maxPrice, sort, revision]);

  function selectCategory(next) {
    setCategory(next);
    const nextParams = new URLSearchParams(params);
    if (next === 'All') nextParams.delete('category');
    else nextParams.set('category', next);
    setParams(nextParams);
  }

  function reset() {
    setSearch('');
    setCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
    setParams({});
  }

  return (
    <>
      <div className="page-header"><div className="container"><h1>Shop All Products</h1><p>Discover our curated collection of premium goods.</p></div></div>
      <main className="container products-layout">
        <aside className="sidebar">
          <div className="filter-group"><h3>Search</h3><input type="search" className="form-control" placeholder="Search products..." value={search} onChange={event => setSearch(event.target.value)} /></div>
          <div className="filter-group"><h3>Categories</h3><ul className="category-list">{categories.map(item => <li key={item}><button type="button" className={`category-btn${category === item ? ' active' : ''}`} onClick={() => selectCategory(item)}>{item === 'All' ? 'All Categories' : item}</button></li>)}</ul></div>
          <div className="filter-group"><h3>Price Range</h3><div className="price-inputs"><input type="number" className="form-control" placeholder="Min" min="0" value={minPrice} onChange={event => setMinPrice(event.target.value)} /><span>-</span><input type="number" className="form-control" placeholder="Max" min="0" value={maxPrice} onChange={event => setMaxPrice(event.target.value)} /></div></div>
          <button type="button" className="btn btn-outline btn-block" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={reset}>Reset Filters</button>
        </aside>
        <section className="product-listing">
          <div className="listing-toolbar"><div className="results-count">Showing <span>{products.length}</span> products</div><div className="sort-control"><label htmlFor="sort-select">Sort by:</label><select id="sort-select" className="form-control" value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="name-asc">Name: A-Z</option></select></div></div>
          {products.length ? <div className="products-grid">{products.map(product => <ProductCard key={product.id} product={product} onWishlistChange={() => setRevision(value => value + 1)} />)}</div> : <div className="empty-state"><h3>No products found</h3><p>Try adjusting your search or filters.</p><button type="button" className="btn btn-primary" onClick={reset}>Clear Filters</button></div>}
        </section>
      </main>
    </>
  );
}
