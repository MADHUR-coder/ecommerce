import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getApiErrorMessage, useGetProductsQuery } from '../services/api';

const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Beauty', 'Sports', 'Accessories'];
const sortValues = {
  featured: 'featured',
  'price-low': 'price_asc',
  'price-high': 'price_desc',
  'name-asc': 'name_asc'
};

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || 'All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(params.get('search') || '');
    setCategory(params.get('category') || 'All');
    setPage(1);
  }, [params]);

  const query = {
    search,
    category: category === 'All' ? undefined : category,
    minPrice,
    maxPrice,
    sort: sortValues[sort],
    page,
    limit: 20
  };
  const { data, isLoading, isFetching, error, refetch } = useGetProductsQuery(query);
  const products = data?.products || [];
  const pagination = data?.pagination;

  function selectCategory(next) {
    setCategory(next);
    setPage(1);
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
    setPage(1);
    setParams({});
  }

  return (
    <>
      <div className="page-header"><div className="container"><h1>Shop All Products</h1><p>Discover our curated collection of premium goods.</p></div></div>
      <main className="container products-layout">
        <aside className="sidebar">
          <div className="filter-group"><h3>Search</h3><input type="search" className="form-control" placeholder="Search products..." value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></div>
          <div className="filter-group"><h3>Categories</h3><ul className="category-list">{categories.map(item => <li key={item}><button type="button" className={`category-btn${category === item ? ' active' : ''}`} onClick={() => selectCategory(item)}>{item === 'All' ? 'All Categories' : item}</button></li>)}</ul></div>
          <div className="filter-group"><h3>Price Range</h3><div className="price-inputs"><input type="number" className="form-control" placeholder="Min" min="0" value={minPrice} onChange={event => { setMinPrice(event.target.value); setPage(1); }} /><span>-</span><input type="number" className="form-control" placeholder="Max" min="0" value={maxPrice} onChange={event => { setMaxPrice(event.target.value); setPage(1); }} /></div></div>
          <button type="button" className="btn btn-outline btn-block" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={reset}>Reset Filters</button>
        </aside>
        <section className="product-listing">
          <div className="listing-toolbar"><div className="results-count">Showing <span>{pagination?.total ?? products.length}</span> products</div><div className="sort-control"><label htmlFor="sort-select">Sort by:</label><select id="sort-select" className="form-control" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="featured">Featured</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="name-asc">Name: A-Z</option></select></div></div>
          {isLoading ? <p className="loading-state">Loading products…</p> : error ? <div className="error-state" role="alert"><p>{getApiErrorMessage(error)}</p><button type="button" className="btn btn-primary" onClick={refetch}>Try again</button></div> : products.length ? <>
            <div className="products-grid" aria-busy={isFetching}>{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
            {pagination?.pages > 1 && <div className="pagination-controls"><button type="button" className="btn btn-outline" disabled={page <= 1 || isFetching} onClick={() => setPage(current => current - 1)}>Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button type="button" className="btn btn-outline" disabled={page >= pagination.pages || isFetching} onClick={() => setPage(current => current + 1)}>Next</button></div>}
          </> : <div className="empty-state"><h3>No products found</h3><p>Try adjusting your search or filters.</p><button type="button" className="btn btn-primary" onClick={reset}>Clear Filters</button></div>}
        </section>
      </main>
    </>
  );
}
