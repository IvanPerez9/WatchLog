/**
 * Entry point de la aplicación
 * Similar al método main() en Java
 * 
 * ReactDOM.createRoot es como iniciar el servidor Spring Boot
 * "Monta" la aplicación React en el div#root del HTML
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import '@fontsource/marcellus/latin-400.css';
import './index.css';
import App from './app.jsx';

// Obtener el elemento del DOM donde montar la app
const rootElement = document.getElementById('root');

// Crear la raíz de React y renderizar el componente App
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);