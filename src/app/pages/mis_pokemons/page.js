"use client";

import React, { useState, useEffect } from 'react';
import Header from '../../components/header.jsx';
import { getCookie, removeCookie } from '../../utils/cookies';
import styles from './mis_pokemons.module.css';

export default function MisPokemonsPage() {
    const [pokemons, setPokemons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        // Obtener usuario de cookies o localStorage
        const currentUser = getCookie('currentUser') || localStorage.getItem('currentUser');

        if (!currentUser) {
            setError('Debes iniciar sesión para ver tus Pokémon');
            setLoading(false);
            return;
        }
        setUser(currentUser);

        const fetchPokemons = async () => {
            try {
                const token = getCookie('token') || localStorage.getItem('token');
                const res = await fetch(`https://pokedex-app-omb3.onrender.com/usuarios/${currentUser}/pokemons`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (!res.ok) {
                    console.error('Error fetching pokemons:', res.status, res.statusText);
                    let errorText = '';
                    try {
                        errorText = await res.text();
                        console.error('Error body:', errorText);
                    } catch (e) {
                        console.error('Could not read error body');
                    }

                    // Handle unauthorized / forbidden explicitly
                    if (res.status === 401 || res.status === 403) {
                        // Clear stored auth to force re-login
                        try {
                            removeCookie('token');
                            removeCookie('currentUser');
                            localStorage.removeItem('token');
                            localStorage.removeItem('currentUser');
                            window.dispatchEvent(new CustomEvent('authChanged', { detail: null }));
                        } catch (e) { /* ignore */ }
                        setError('No autorizado. Por favor inicia sesión de nuevo.');
                        setLoading(false);
                        return;
                    }

                    if (res.status === 404) {
                        throw new Error('No se encontraron Pokémon (404)');
                    }
                    throw new Error(`Error al obtener los datos: ${res.status} ${res.statusText} ${errorText ? '- ' + errorText : ''}`);
                }

                const data = await res.json();
                setPokemons(data);
            } catch (err) {
                console.error(err);
                setError(err.message || 'Ocurrió un error al cargar tus Pokémon capturados.');
            } finally {
                setLoading(false);
            }
        };

        fetchPokemons();
    }, []);

    return (
        <div className={styles.mainWrapper}>
            <Header />
            <div className={styles.container}>
                <a href="/pages/inicio" className={styles.backButton}>← Volver al inicio</a>

                <h1 className={styles.title}>Mis Pokémon Capturados</h1>

                {loading && <div className={styles.loading}>Cargando tus Pokémon...</div>}

                {error && <div className={styles.error}>{error}</div>}

                {!loading && !error && pokemons.length === 0 && (
                    <div className={styles.empty}>
                        <p>Aún no has capturado ningún Pokémon.</p>
                        <p>¡Ve a explorar y atrapa algunos!</p>
                    </div>
                )}

                {!loading && !error && pokemons.length > 0 && (
                    <div className={styles.grid}>
                        {pokemons.map((pokemon, index) => (
                            <div key={index} className={styles.card}>
                                <div className={styles.imageContainer}>
                                    <img
                                        src={pokemon.urlImagen || '/img/placeholder.png'}
                                        alt={pokemon.nombre}
                                        className={styles.pokemonImage}
                                        onError={(e) => { e.target.src = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/0.png'; }}
                                    />
                                </div>
                                <h3 className={styles.pokemonName}>{pokemon.nombre}</h3>
                                {/* Si la API devuelve más datos como nivel o tipo, se pueden agregar aquí */}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
