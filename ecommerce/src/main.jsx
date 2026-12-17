import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { store } from './app/store.js';
import { ThemeProvider } from './context/ThemeContext.jsx';
import '../css/style.css';
import '../css/home.css';
import '../css/products.css';
import '../css/product.css';
import '../css/cart.css';
import '../css/checkout.css';
import '../css/auth.css';
import '../css/admin.css';
import '../css/theme.css';

const root = document.getElementById('root');
if (!root) {
    throw new Error('React root element was not found.');
}

createRoot(root).render(
    <Provider store={store}>
        <BrowserRouter>
            <ThemeProvider>
                <App />
            </ThemeProvider>
        </BrowserRouter>
    </Provider>
);
