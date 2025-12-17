"use client";

import React, { useEffect, useState } from 'react';
import './pokemon.css';
import { getCookie } from '@/app/utils/cookies';

// Helper: fetch pokemon types by id (returns array of type names)
async function getPokemonTypes(id) {
  try {
    if (TYPE_CACHE[id]) return TYPE_CACHE[id];
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}/`);
    if (!res.ok) return [];
    const data = await res.json();
    const types = (data.types || []).map((t) => t.type.name);
    TYPE_CACHE[id] = types;
    return types;
  } catch (e) {
    return [];
  }
}

// Full 18-type effectiveness chart (attacker -> defender multipliers)
const TYPE_EFFECTIVENESS = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, rock: 2, dark: 2, steel: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, ghost: 0 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, fairy: 2, steel: 0.5 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

// small cache for types fetched during session
const TYPE_CACHE = {};
// cache for base stats
const STATS_CACHE = {};

async function getPokemonBaseStats(id) {
  try {
    if (STATS_CACHE[id]) return STATS_CACHE[id];
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}/`);
    if (!res.ok) return null;
    const data = await res.json();
    const statsObj = {};
    (data.stats || []).forEach((s) => {
      const name = s.stat.name;
      statsObj[name] = s.base_stat;
    });
    STATS_CACHE[id] = statsObj;
    return statsObj;
  } catch (e) {
    return null;
  }
}

function computeInstanceStats(baseStats = {}, level = 1) {
  const bs = baseStats || {};
  const hpBase = bs.hp || 10;
  const atkBase = bs.attack || 5;
  const defBase = bs.defense || 5;
  const spAtkBase = bs['special-attack'] || 5;
  const spDefBase = bs['special-defense'] || 5;
  const speedBase = bs.speed || 5;
  const hp = Math.floor(((2 * hpBase) * level) / 100 + level + 10);
  const attack = Math.floor(((2 * atkBase) * level) / 100 + 5);
  const defense = Math.floor(((2 * defBase) * level) / 100 + 5);
  const spAttack = Math.floor(((2 * spAtkBase) * level) / 100 + 5);
  const spDefense = Math.floor(((2 * spDefBase) * level) / 100 + 5);
  const speed = Math.floor(((2 * speedBase) * level) / 100 + 5);
  return { hp, attack, defense, spAttack, spDefense, speed };
}

function typeMultiplier(attackerTypes = [], defenderTypes = []) {
  if (!attackerTypes || attackerTypes.length === 0) return 1;
  if (!defenderTypes || defenderTypes.length === 0) return 1;
  let mult = 1;
  for (const a of attackerTypes) {
    for (const d of defenderTypes) {
      const row = TYPE_EFFECTIVENESS[a];
      if (row && Object.prototype.hasOwnProperty.call(row, d)) {
        mult *= row[d];
      } else {
        mult *= 1;
      }
    }
  }
  return mult;
}

function calcDamage(level, attackerTypes = [], defenderTypes = []) {
  const rnd = (n) => Math.floor(Math.random() * n) + 1;
  const base = rnd(Math.max(1, level * 2));
  const mult = typeMultiplier(attackerTypes, defenderTypes) || 1;
  const dmg = Math.max(1, Math.floor(base * mult));
  return dmg;
}

// Utility: fetch with limited concurrency
async function fetchWithConcurrency(urls, worker) {
  const results = [];
  const concurrency = 6;
  let idx = 0;

  async function runner() {
    while (true) {
      let i = idx;
      idx += 1;
      if (i >= urls.length) return;
      try {
        const res = await worker(urls[i], i);
        results[i] = res;
      } catch (e) {
        results[i] = { error: e };
      }
    }
  }

  const workers = [];
  for (let i = 0; i < concurrency; i++) workers.push(runner());
  await Promise.all(workers);
  return results;
}

export default function PokemonsByZone() {
  const [pokemons, setPokemons] = useState([]);
  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [zonePokemons, setZonePokemons] = useState([]);
  const [loadingZone, setLoadingZone] = useState(false);
  const [zoneTheme, setZoneTheme] = useState('default');
  
  useEffect(() => {
    try {
      const classes = Array.from(document.body.classList).filter((c) => c.startsWith('zone-'));
      classes.forEach((c) => document.body.classList.remove(c));
      if (zoneTheme) document.body.classList.add(`zone-${zoneTheme}`);
      return () => {
        if (zoneTheme) document.body.classList.remove(`zone-${zoneTheme}`);
      };
    } catch (e) { }
  }, [zoneTheme]);

  const [currentUser, setCurrentUser] = useState(() => {
    try { return getCookie('currentUser') || localStorage.getItem('currentUser') || null; } catch (e) { return null; }
  });

  const [roster, setRoster] = useState([]);

  useEffect(() => {
    function loadForUser(user) {
      try {
        if (!user) {
          const legacy = localStorage.getItem('roster');
          if (legacy) {
            const parsed = JSON.parse(legacy || '[]');
            if (Array.isArray(parsed)) {
              setRoster(parsed);
              return;
            }
            if (parsed && typeof parsed === 'object') {
              const migrated = Object.keys(parsed).map((k, idx) => {
                const v = parsed[k] || {};
                return {
                  id: v.id || `${v.originalId || k}-migr-${idx}`,
                  originalId: v.originalId || Number(k) || v.currentId || null,
                  currentId: v.currentId || v.originalId || Number(k) || null,
                  name: v.name || '',
                  image: v.image || '',
                  level: v.level || 1,
                  xp: v.xp || 0,
                  inTeam: v.inTeam !== false,
                };
              });
              setRoster(migrated);
              return;
            }
          }
          setRoster([]);
          return;
        }
        const key = `roster:${user}`;
        const raw = localStorage.getItem(key) || '[]';
        const parsed = JSON.parse(raw || '[]');
        if (Array.isArray(parsed)) {
          const withInTeam = parsed.map((p) => ({
            ...p,
            inTeam: p.inTeam !== false,
          }));
          setRoster(withInTeam);
        } else {
          setRoster([]);
        }
      } catch (e) {
        setRoster([]);
      }
    }
    loadForUser(currentUser);
    function onAuth(e) {
      const name = (e && e.detail) || getCookie('currentUser') || localStorage.getItem('currentUser') || null;
      setCurrentUser(name);
      loadForUser(name);
    }
    window.addEventListener('authChanged', onAuth);
    function onStorage(e) {
      if (e.key === `currentUser`) {
        onAuth();
      }
    }
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('authChanged', onAuth);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const ZONE_SIZE = 15;
  const EARLY_ZONES = 3;
  const XP_PER_CAPTURE = 40;
  const EVOLVE_LEVEL = 16;
  const levelXp = (level) => Math.max(20, level * 60);

  useEffect(() => {
    try {
      const key = currentUser ? `roster:${currentUser}` : 'roster';
      localStorage.setItem(key, JSON.stringify(roster));
    } catch (e) { }
  }, [roster]);

  const [captureResult, setCaptureResult] = useState({});

  const getMaxRosterLevel = () => {
    const teamMembers = roster.filter((r) => r.inTeam);
    if (!teamMembers || teamMembers.length === 0) return 0;
    return Math.max(...teamMembers.map((r) => r.level || 0));
  };

  const zoneRequiredLevel = (zone) => {
    return (zone.id - 1) * 5;
  };

  const isZoneUnlocked = (zone) => {
    return getMaxRosterLevel() >= zoneRequiredLevel(zone);
  };

  const BASE_CAPTURE_CHANCE = 0.35;
  const NONBASE_CAPTURE_CHANCE = 0.15;
  const MAX_CAPTURE_BONUS = 0.15;
  const REVIVE_MS = 10 * 1000;

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const addCaptured = (id, name, image) => {
    addCapturedWithLevel(id, name, image, 1);
  };

  const savePokemonToBackend = async (username, pokemonData) => {
    if (!username) return;
    try {
      const token = getCookie('token') || localStorage.getItem('token');
      const res = await fetch(`https://pokedex-app-omb3.onrender.com/usuarios/${username}/pokemons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(pokemonData)
      });

      if (!res.ok) {
        console.error("Failed to save pokemon to backend:", res.status, res.statusText);
      }
    } catch (e) {
      console.error("Failed to save pokemon to backend", e);
    }
  };

  const addCapturedWithLevel = (id, name, image, level = 1) => {
    const instanceId = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    savePokemonToBackend(currentUser, { id: id, nombre: name, urlImagen: image });

    setRoster((prev) => {
      const copy = [...prev];
      const teamCount = copy.filter((p) => p.inTeam).length;
      const entry = {
        id: instanceId,
        originalId: id,
        currentId: id,
        name,
        image,
        level: level,
        xp: 0,
        inTeam: teamCount < 6,
      };
      copy.push(entry);
      const teamMembers = copy.filter((c) => c.inTeam);
      teamMembers.forEach((c) => {
        c.xp = (c.xp || 0) + XP_PER_CAPTURE;
        while (c.xp >= levelXp(c.level)) {
          c.xp -= levelXp(c.level);
          c.level += 1;
        }
      });
      return copy;
    });
    (async () => {
      try {
        const [types, baseStats] = await Promise.all([getPokemonTypes(id), getPokemonBaseStats(id)]);
        const instStats = computeInstanceStats(baseStats || {}, level);
        setRoster((prev) => {
          const copy = [...(prev || [])];
          const idx = copy.findIndex((c) => c.id === instanceId);
          if (idx !== -1) {
            copy[idx] = { ...copy[idx], types: types || [], baseStats: baseStats || null, stats: instStats };
          }
          return copy;
        });
      } catch (e) {
      }
    })();
  };

  const removeCaptured = (id) => {
    setRoster((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleTeam = (id) => {
    setRoster((prev) => {
      if (!prev) return prev;
      const copy = [...prev];
      const idx = copy.findIndex((p) => p.id === id);
      if (idx === -1) return prev;

      const isInTeam = copy[idx].inTeam;
      if (!isInTeam) {
        const teamCount = copy.filter((p) => p.inTeam).length;
        if (teamCount >= 6) {
          alert('El equipo está lleno (máximo 6 Pokémon)');
          return prev;
        }
        copy[idx] = { ...copy[idx], inTeam: true };
      } else {
        copy[idx] = { ...copy[idx], inTeam: false };
      }
      return copy;
    });
  };

  const attemptCapture = async (pokemon, canCapture) => {
    if (!canCapture) return;
    const maxLevel = getMaxRosterLevel();
    const bonus = Math.min(MAX_CAPTURE_BONUS, maxLevel / 100);
    const base = pokemon.isBase ? BASE_CAPTURE_CHANCE : NONBASE_CAPTURE_CHANCE;
    const chance = Math.max(0.02, Math.min(0.98, base + bonus));
    const roll = Math.random();
    if (roll < chance) {
      addCaptured(pokemon.id, pokemon.name, pokemon.image);
      setCaptureResult((s) => ({ ...s, [pokemon.id]: { ok: true, msg: '¡Capturado!' } }));
      try {
        setTimeout(() => {
          forceSpawn();
        }, 400);
      } catch (e) { }
    } else {
      setCaptureResult((s) => ({ ...s, [pokemon.id]: { ok: false, msg: 'Falló la captura' } }));
    }
    setTimeout(() => {
      setCaptureResult((s) => {
        const copy = { ...s };
        delete copy[pokemon.id];
        return copy;
      });
    }, 2000);
  };

  const attemptCaptureWild = (wildPokemon) => {
    if (!wildPokemon) return;
    if (captureCooldowns[wildPokemon.id]) return;
    
    const maxLevel = getMaxRosterLevel();
    const bonus = Math.min(MAX_CAPTURE_BONUS, maxLevel / 100);
    const base = wildPokemon.isBase ? BASE_CAPTURE_CHANCE : NONBASE_CAPTURE_CHANCE;
    const levelBonus = Math.min(0.12, wildPokemon.wildLevel / 100);
    const hpFactor = wildPokemon.battle ? (1 - (wildPokemon.battle.wild.hp / wildPokemon.battle.wild.maxHp)) : 0;
    const hpBonus = hpFactor * 0.9;
    const chance = Math.max(0.01, Math.min(0.98, base + bonus + levelBonus + hpBonus));
    const roll = Math.random();
    
    if (roll < chance) {
      addCapturedWithLevel(wildPokemon.id, wildPokemon.name, wildPokemon.image, wildPokemon.wildLevel || 1);
      setCaptureResult((s) => ({ ...s, [wildPokemon.id]: { ok: true, msg: `¡Capturado (niv ${wildPokemon.wildLevel})!` } }));
      setCaptureCooldowns((prev) => ({ ...prev, [wildPokemon.id]: true }));
      setTimeout(() => {
        setCaptureCooldowns((prev) => {
          const copy = { ...prev };
          delete copy[wildPokemon.id];
          return copy;
        });
      }, COOLDOWN_MS);
      setTimeout(() => {
        setWild(null);
        try {
          setTimeout(() => {
            forceSpawn();
          }, 300);
        } catch (e) { }
      }, 200);
    } else {
      setCaptureResult((s) => ({ ...s, [wildPokemon.id]: { ok: false, msg: 'Falló la captura' } }));
      try {
        const FLEE_BASE = 0.25;
        const fleeChance = Math.min(0.6, FLEE_BASE + ((wildPokemon.wildLevel || 1) * 0.02));
        if (Math.random() < fleeChance) {
          setCaptureResult((s) => ({ ...s, [wildPokemon.id]: { ok: false, msg: '¡Se escapó!' } }));
          setTimeout(() => {
            setWild(null);
            setTimeout(() => forceSpawn(), 600);
          }, 300);
        }
      } catch (e) { }
    }
    setTimeout(() => {
      setCaptureResult((s) => {
        const copy = { ...s };
        delete copy[wildPokemon.id];
        return copy;
      });
    }, 2000);
  };

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=151');
        const data = await res.json();
        const list = data.results.map((p, idx) => ({
          id: idx + 1,
          name: p.name,
          image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${idx + 1}.png`,
        }));
        if (!mounted) return;
        setPokemons(list);
        const z = [];
        for (let i = 0; i < list.length; i += ZONE_SIZE) {
          const slice = list.slice(i, i + ZONE_SIZE);
          const zoneIndex = Math.floor(i / ZONE_SIZE);
          const zid = zoneIndex + 1;
          const minLevel = zoneIndex * 3 + 1;
          const maxLevel = (zoneIndex + 1) * 3;
          z.push({
            id: zid,
            name: `Zona ${zid}`,
            startId: slice[0].id,
            endId: slice[slice.length - 1].id,
            count: slice.length,
            minLevel,
            maxLevel,
          });
        }
        setZones(z);
      } catch (err) {
        console.error('Error loading pokemon list', err);
      }
    }
    load();
    return () => (mounted = false);
  }, []);

  const openZone = async (zone) => {
    setSelectedZone(zone);
    try {
      const DEFAULT_ZONE_THEMES = ['forest', 'rock', 'water', 'volcanic', 'storm', 'tundra', 'spooky', 'sky', 'mystic', 'industrial', 'mountain', 'plain'];
      const fallback = DEFAULT_ZONE_THEMES[(zone.id - 1) % DEFAULT_ZONE_THEMES.length] || 'default';
      setZoneTheme(fallback);
    } catch (e) {
      setZoneTheme('default');
    }
    setZonePokemons([]);
    setLoadingZone(true);
    try {
      const list = pokemons.filter((p) => p.id >= zone.startId && p.id <= zone.endId);
      const urls = list.map((p) => `https://pokeapi.co/api/v2/pokemon-species/${p.id}/`);
      const results = await fetchWithConcurrency(urls, async (url, i) => {
        const res = await fetch(url);
        if (!res.ok) return { isBase: false, error: true };
        const data = await res.json();
        const isBase = data.evolves_from_species === null;
        return { isBase };
      });

      const mapped = list.map((p, i) => ({ ...p, isBase: !!results[i] && !!results[i].isBase }));
      const ids = mapped.map((m) => m.id);
      const typeResults = await fetchWithConcurrency(ids, async (id) => {
        try {
          const [types, baseStats] = await Promise.all([getPokemonTypes(id), getPokemonBaseStats(id)]);
          return { types: types || [], baseStats: baseStats || null };
        } catch (e) {
          return { types: [], baseStats: null };
        }
      });
      const mappedWithTypes = mapped.map((m, i) => ({ ...m, types: typeResults[i].types || [], baseStats: typeResults[i].baseStats || null }));
      setZonePokemons(mappedWithTypes);
      try {
        const typeCounts = {};
        for (const m of mappedWithTypes) {
          (m.types || []).forEach((t) => { typeCounts[t] = (typeCounts[t] || 0) + 1; });
        }
        const entries = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);
        const topType = entries.length ? entries[0][0] : null;
        function mapTypeToTheme(t) {
          if (!t) return 'default';
          if (['grass', 'bug'].includes(t)) return 'forest';
          if (['rock', 'ground'].includes(t)) return 'rock';
          if (['water'].includes(t)) return 'water';
          if (['fire'].includes(t)) return 'volcanic';
          if (['electric'].includes(t)) return 'storm';
          if (['ice'].includes(t)) return 'tundra';
          if (['ghost', 'dark'].includes(t)) return 'spooky';
          if (['flying'].includes(t)) return 'sky';
          if (['fairy', 'psychic'].includes(t)) return 'mystic';
          if (['steel'].includes(t)) return 'industrial';
          if (['dragon'].includes(t)) return 'mountain';
          if (['normal'].includes(t)) return 'plain';
          return 'default';
        }
        const detected = mapTypeToTheme(topType);
        if (detected && detected !== 'default') setZoneTheme(detected);
      } catch (e) {
        setZoneTheme('default');
      }
    } catch (err) {
      console.error('Error loading zone pokemons', err);
    } finally {
      setLoadingZone(false);
    }
  };

  const [wild, setWild] = useState(null);
  const [captureCooldowns, setCaptureCooldowns] = useState({});
  const COOLDOWN_MS = 3000;
  const [sortKey, setSortKey] = useState('capturedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [dragSourceId, setDragSourceId] = useState(null);
  const [invFilterText, setInvFilterText] = useState('');
  const [invFilterType, setInvFilterType] = useState('');
  const [invSortKey, setInvSortKey] = useState('capturedAt');
  const [invSortOrder, setInvSortOrder] = useState('desc');

  const sortedRoster = (() => {
    const copy = [...roster];
    const order = sortOrder === 'desc' ? -1 : 1;
    if (sortKey === 'level') {
      copy.sort((a, b) => (b.level - a.level) * order);
    } else if (sortKey === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name) * order);
    } else if (sortKey === 'pokedex') {
      copy.sort((a, b) => (a.originalId - b.originalId) * order);
    } else {
      copy.sort((a, b) => (a.id < b.id ? 1 : -1) * order);
    }
    return copy;
  })();

  const inventoryTypes = (() => {
    const set = new Set();
    roster.forEach((r) => {
      (r.types || []).forEach((t) => set.add(t));
    });
    return Array.from(set).sort();
  })();

  const sortedInventory = (() => {
    const copy = roster.filter((r) => !r.inTeam);
    const text = (invFilterText || '').trim().toLowerCase();
    const type = (invFilterType || '').trim().toLowerCase();
    let filtered = copy.filter((p) => {
      if (text && !p.name.toLowerCase().includes(text)) return false;
      if (type) {
        const types = (p.types || []).map((t) => t.toLowerCase());
        if (!types.includes(type)) return false;
      }
      return true;
    });
    const order = invSortOrder === 'desc' ? -1 : 1;
    if (invSortKey === 'level') {
      filtered.sort((a, b) => (b.level - a.level) * order);
    } else if (invSortKey === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name) * order);
    } else if (invSortKey === 'pokedex') {
      filtered.sort((a, b) => (a.originalId - b.originalId) * order);
    } else {
      filtered.sort((a, b) => (a.id < b.id ? 1 : -1) * order);
    }
    return filtered;
  })();

  const handleTeamDragStart = (e, id) => {
    try {
      setDragSourceId(id);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    } catch (err) { }
  };

  const handleTeamDragOver = (e) => {
    e.preventDefault();
    try { e.dataTransfer.dropEffect = 'move'; } catch (err) { }
  };

  const handleTeamDrop = (e, targetId) => {
    e.preventDefault();
    const srcId = dragSourceId || e.dataTransfer.getData('text/plain');
    if (!srcId) return;
    if (srcId === targetId) {
      setDragSourceId(null);
      return;
    }
    setRoster((prev) => {
      const copy = [...(prev || [])];
      const fromIdx = copy.findIndex((p) => p.id === srcId);
      const toIdx = copy.findIndex((p) => p.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
    setDragSourceId(null);
  };

  const handleTeamDragEnd = () => {
    setDragSourceId(null);
  };
  
  const spawnWild = () => {
    if (!selectedZone || !zonePokemons.length) return;
    setWild((prevWild) => {
      if (prevWild && prevWild.battle && !prevWild.battle.ended) return prevWild;
      const zoneIndex = selectedZone.id - 1;
      const pool = zonePokemons.filter((p) => (zoneIndex < EARLY_ZONES ? p.isBase : true));
      if (!pool.length) return prevWild;
      let pick = pool[Math.floor(Math.random() * pool.length)];
      if (prevWild && pool.length > 1) {
        let attempts = 0;
        while (pick.id === prevWild.id && attempts < 6) {
          pick = pool[Math.floor(Math.random() * pool.length)];
          attempts += 1;
        }
      }
      const minL = (selectedZone && selectedZone.minLevel) || 1;
      const maxL = (selectedZone && selectedZone.maxLevel) || Math.max(1, selectedZone.id * 3);
      const lvl = Math.floor(Math.random() * (maxL - minL + 1)) + minL;
      const w = { ...pick, wildLevel: lvl, appearedAt: Date.now() };
      (async () => {
        try {
          const [types, baseStats] = await Promise.all([getPokemonTypes(pick.id), getPokemonBaseStats(pick.id)]);
          const instStats = computeInstanceStats(baseStats || {}, lvl);
          setWild((cur) => (cur && cur.id === pick.id ? { ...cur, types, baseStats, stats: instStats } : cur));
        } catch (e) { }
      })();
      return w;
    });
  };

  const forceSpawn = () => {
    if (!selectedZone || !zonePokemons.length) return;
    const zoneIndex = selectedZone.id - 1;
    const pool = zonePokemons.filter((p) => (zoneIndex < EARLY_ZONES ? p.isBase : true));
    if (!pool.length) return;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (wild && pool.length > 1) {
      let attempts = 0;
      while (pick.id === wild.id && attempts < 6) {
        pick = pool[Math.floor(Math.random() * pool.length)];
        attempts += 1;
      }
    }
    const minL = (selectedZone && selectedZone.minLevel) || 1;
    const maxL = (selectedZone && selectedZone.maxLevel) || Math.max(1, selectedZone.id * 3);
    const lvl = Math.floor(Math.random() * (maxL - minL + 1)) + minL;
    const w = { ...pick, wildLevel: lvl, appearedAt: Date.now() };
    setWild(w);
    (async () => {
      try {
        const [types, baseStats] = await Promise.all([getPokemonTypes(pick.id), getPokemonBaseStats(pick.id)]);
        const instStats = computeInstanceStats(baseStats || {}, lvl);
        setWild((cur) => (cur && cur.id === pick.id ? { ...cur, types, baseStats, stats: instStats } : cur));
      } catch (e) { }
    })();
  };

  useEffect(() => {
    if (!selectedZone || !zonePokemons.length) return;
    spawnWild();
    return undefined;
  }, [selectedZone, zonePokemons]);

  const handleEvolveInstance = async (instanceId) => {
    const idx = roster.findIndex((r) => r.id === instanceId);
    if (idx === -1) return;
    const entry = roster[idx];
    try {
      const speciesRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${entry.currentId}/`);
      if (!speciesRes.ok) return;
      const species = await speciesRes.json();
      if (!species.evolution_chain || !species.evolution_chain.url) return;
      const chainRes = await fetch(species.evolution_chain.url);
      if (!chainRes.ok) return;
      const chain = await chainRes.json();
      function findNode(node, name) {
        if (!node) return null;
        if (node.species && node.species.name === name) return node;
        for (const child of node.evolves_to || []) {
          const found = findNode(child, name);
          if (found) return found;
        }
        return null;
      }
      const node = findNode(chain.chain, entry.name);
      if (!node) return;
      const next = (node.evolves_to && node.evolves_to[0]) || null;
      if (!next) return;
      const nextSpeciesUrl = next.species.url; 
      const parts = nextSpeciesUrl.split('/').filter(Boolean);
      const nextId = parseInt(parts[parts.length - 1], 10);
      if (!nextId) return;
      
      setRoster((prev) => {
        const copy = [...prev];
        const e = { ...copy[idx] };
        e.currentId = nextId;
        e.name = next.species.name;
        e.image = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${nextId}.png`;
        copy[idx] = e;
        return copy;
      });
    } catch (err) {
      console.error('Error evolving', err);
    }
  };

  useEffect(() => {
    if (!wild || !wild.battle || wild.battle.ended) return;

    const interval = setInterval(() => {
      setWild((w) => {
        if (!w || !w.battle || w.battle.ended) return w;
        const b = { ...w.battle };

        const wildStats = (w && w.stats) || { hp: Math.max(8, (w && w.wildLevel) * 8 + 10), attack: 6, defense: 6, speed: 5 };
        const playerEntry = roster.find((r) => r.id === b.player.id) || {};
        const playerStats = playerEntry.stats || { hp: b.player.maxHp || 10, attack: Math.max(5, (playerEntry.level || 1) * 2), defense: 6, speed: 5 };
        const wildTypes = (w && w.types) || [];
        const playerTypes = playerEntry.types || [];

        const wildSpeed = wildStats.speed || 1;
        const playerSpeed = playerStats.speed || 1;
        const playerFirst = playerSpeed >= wildSpeed;

        function doWildAttack() {
          const wildAttackStat = (2 * (wildStats.attack || 6) * (w.wildLevel || 1) / 100 + 5);
          const playerDefenseStat = (playerStats.defense || 6) + 5;
          const dmg = Math.max(1, Math.floor((wildAttackStat / playerDefenseStat) * typeMultiplier(wildTypes, playerTypes)));
          b.player.hp = Math.max(0, b.player.hp - dmg);
          b.log = [...b.log, `Salvaje causó ${dmg} de daño.`];
        }

        function doPlayerAttack() {
          const playerAttackStat = (2 * (playerStats.attack || 6) * (playerEntry.level || 1) / 100 + 5);
          const wildDefenseStat = (wildStats.defense || 6) + 5;
          const dmg = Math.max(1, Math.floor((playerAttackStat / wildDefenseStat) * typeMultiplier(playerTypes, wildTypes)));
          b.wild.hp = Math.max(0, b.wild.hp - dmg);
          b.log = [...b.log, `Tu Pokémon causó ${dmg} de daño.`];
        }

        if (playerFirst) {
          if (b.player.hp > 0 && b.player.id) doPlayerAttack();
          if (b.wild.hp > 0) doWildAttack();
        } else {
          doWildAttack();
          if (b.player.hp > 0 && b.player.id) doPlayerAttack();
        }

        let spawnedAfterWin = false;
        if (b.wild.hp <= 0) {
          b.ended = true;
          b.log = [...b.log, '¡Has debilitado al salvaje! Puedes intentar capturarlo con mayor probabilidad.'];
          try {
            const xpTotal = Math.max(10, w.wildLevel * 15);
            const activeId = b.player.id;
            const activeXP = Math.ceil(xpTotal * 0.7);
            const othersXP = xpTotal - activeXP;
            setRoster((prev) => {
              if (!prev || prev.length === 0) return prev;
              const copy = prev.map((c) => ({ ...c }));
              const teamMembers = copy.filter((c) => c.inTeam);
              const othersCount = teamMembers.filter((c) => c.id !== activeId).length;

              for (let i = 0; i < copy.length; i++) {
                if (!copy[i].inTeam) continue; 
                if (copy[i].id === activeId) {
                  copy[i].xp = (copy[i].xp || 0) + activeXP;
                  while (copy[i].xp >= levelXp(copy[i].level)) {
                    copy[i].xp -= levelXp(copy[i].level);
                    copy[i].level += 1;
                  }
                } else if (othersCount > 0) {
                  const share = Math.floor(othersXP / othersCount);
                  copy[i].xp = (copy[i].xp || 0) + share;
                  while (copy[i].xp >= levelXp(copy[i].level)) {
                    copy[i].xp -= levelXp(copy[i].level);
                    copy[i].level += 1;
                  }
                }
              }
              return copy;
            });
          } catch (e) {
            console.error('Error awarding battle XP', e);
          }
          spawnedAfterWin = true;
        }

        if (b.player.hp <= 0) {
          b.player.hp = 0;
          b.log = [...b.log, 'Tu Pokémon se debilitó. Espera para que se recupere o cambia a otro.'];
          b.player.ended = true;
          b.ended = false;
          try {
            const faintedId = b.player.id;
            if (faintedId) {
              setRoster((prev) => {
                const copy = prev.map((c) => ({ ...c }));
                const idx2 = copy.findIndex((c) => c.id === faintedId);
                if (idx2 !== -1) {
                  copy[idx2].faintedUntil = Date.now() + REVIVE_MS;
                }
                return copy;
              });
            }
          } catch (e) { }
          try {
            const nextAvailable = (roster || []).find((c) => c.id !== b.player.id && !(c.faintedUntil && c.faintedUntil > Date.now()));
            if (nextAvailable) {
              const nextMaxHp = Math.max(8, nextAvailable.level * 8 + 10);
              b.player = { id: nextAvailable.id, hp: nextMaxHp, maxHp: nextMaxHp };
              b.log = [...b.log, `Enviaste a ${nextAvailable.name} a combatir.`];
            } else {
              b.ended = true;
              b.log = [...b.log, 'No te quedan Pokémon disponibles. La batalla terminó.'];
            }
          } catch (e) { }
        }

        const newW = { ...w, battle: b };
        if (spawnedAfterWin) {
          setTimeout(() => {
            setWild(null);
            setTimeout(() => forceSpawn(), 600);
          }, 400);
        }
        return newW;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [wild, roster]);

  return (
    <div className={`pokemonsPage ${zoneTheme ? `zone-${zoneTheme}` : ''}`}>
      <h2>Zonas</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {zones.map((z) => {
          const unlocked = isZoneUnlocked(z) || z.id === 1;
          return (
            <button
              key={z.id}
              onClick={() => unlocked && openZone(z)}
              disabled={!unlocked}
              className={selectedZone && selectedZone.id === z.id ? 'activeZone' : ''}
              title={!unlocked ? `Requiere nivel ${zoneRequiredLevel(z)} para desbloquear` : ''}
            >
              {z.name} ({z.startId}-{z.endId})
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 16 }}>
        {selectedZone ? (
          <div className="pk-card zoneContainer">
            <h3 className="zoneTitle">{selectedZone.name}</h3>
            {loadingZone ? (
              <p>Cargando pokemons de la zona...</p>
            ) : (
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 2 }}>
                  {wild && (
                    <div className="pk-card wildContainer">
                      {!wild.battle ? (
                        <React.Fragment>
                          <div style={{ textAlign: 'center', marginBottom: 12 }}>
                            <img src={wild.image} alt={wild.name} style={{ width: 120, height: 120 }} />
                            <h2 style={{ margin: '8px 0 0 0', fontSize: 20 }}>{wild.name}</h2>
                            <p style={{ margin: '4px 0', fontSize: 14, color: '#666' }}>Nivel {wild.wildLevel}</p>
                          </div>
                          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }} className="wild-actions">
                            <button onClick={() => attemptCaptureWild(wild)} disabled={!!captureCooldowns[wild.id]} className="pk-btn-primary">Capturar</button>
                            <button onClick={() => {
                              setWild((w) => {
                                if (!w) return w;
                                if (!w.battle) {
                                  const wildHp = Math.max(5, w.wildLevel * 8);
                                  const firstPokemon = roster.filter((r) => r.inTeam).length > 0 ? roster.find((r) => r.inTeam) : roster[0];
                                  const playerId = firstPokemon ? firstPokemon.id : null;
                                  const playerMaxHp = firstPokemon ? Math.max(8, firstPokemon.level * 8 + 10) : 0;
                                  return { ...w, battle: { player: { id: playerId, hp: playerMaxHp, maxHp: playerMaxHp }, wild: { hp: wildHp, maxHp: wildHp }, log: playerId ? [`¡Comienza la batalla!`, `Enviaste a ${firstPokemon.name}!`] : [], ended: false } };
                                }
                                return w;
                              });
                            }} style={{ padding: '10px 20px', fontSize: 14, background: '#4caf50', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Luchar</button>
                          </div>
                          {captureResult[wild.id] && <div style={{ marginTop: 12, textAlign: 'center', fontSize: 14, fontWeight: 600, color: captureResult[wild.id].ok ? '#4caf50' : '#ff6b6b' }}>{captureResult[wild.id].msg}</div>}
                        </React.Fragment>
                      ) : (
                        <React.Fragment>
                          <div className="battle-stage pk-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                              <div style={{ flex: 1, textAlign: 'left' }}>
                                <div style={{ marginBottom: 8 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <strong style={{ fontSize: 14 }}>{wild.name}</strong>
                                    <span style={{ fontSize: 12, color: '#666' }}>Nv. {wild.wildLevel}</span>
                                  </div>
                                  <div className='hpBar' style={{ marginTop: 6, height: 12, maxWidth: 180 }}>
                                    <div className='hpFill' style={{ width: `${Math.round((wild.battle.wild.hp / wild.battle.wild.maxHp) * 100)}%` }} />
                                  </div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                  <img src={wild.image} alt={wild.name} style={{ width: 100, height: 100 }} />
                                </div>
                              </div>

                              <div style={{ flex: 1, textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                <div style={{ textAlign: 'center' }}>
                                  {(() => {
                                    const inst = roster.find((r) => r.id === wild.battle.player.id);
                                    return inst ? (
                                      <img src={inst.image} alt={inst.name} style={{ width: 100, height: 100 }} />
                                    ) : null;
                                  })()}
                                </div>
                                <div style={{ marginTop: 8 }}>
                                  {(() => {
                                    const inst = roster.find((r) => r.id === wild.battle.player.id);
                                    return inst ? (
                                      <div style={{ textAlign: 'right' }}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, alignItems: 'center' }}>
                                          <div>
                                            <strong style={{ fontSize: 14 }}>{inst.name}</strong>
                                            <span style={{ marginLeft: 8, fontSize: 12, color: '#666' }}>Nv. {inst.level}</span>
                                          </div>
                                        </div>
                                        <div className='hpBar' style={{ marginTop: 6, height: 12, maxWidth: 180, marginLeft: 'auto' }}>
                                          <div className='hpFill' style={{ width: `${Math.round((wild.battle.player.hp / wild.battle.player.maxHp) * 100)}%` }} />
                                        </div>
                                        <div style={{ fontSize: 12, color: '#333', marginTop: 4, textAlign: 'right' }}>HP: {wild.battle.player.hp}/{wild.battle.player.maxHp}</div>
                                      </div>
                                    ) : null;
                                  })()}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="battle-log pk-card">
                            {wild.battle.log.length === 0 ? (
                              <div style={{ color: '#999' }}>Esperando acciones...</div>
                            ) : (
                              wild.battle.log.slice(-6).map((l, i) => (
                                <div key={i} style={{ marginBottom: 4, color: '#333' }}>
                                  {l}
                                </div>
                              ))
                            )}
                          </div>
                          
                          {!wild.battle.ended ? (
                            <div>
                              <div style={{ marginBottom: 12 }}>
                                <label>Cambiar Pokémon:</label>
                                <select
                                  value={(wild.battle && wild.battle.player && wild.battle.player.id) || ''}
                                  onChange={async (e) => {
                                    const sel = e.target.value || null;
                                    setWild((w) => {
                                      if (!w || !w.battle) return w;
                                      const b = { ...w.battle };
                                      if (!sel) {
                                        b.player = { id: null, hp: 0, maxHp: 0 };
                                      } else {
                                        const inst = roster.find((r) => r.id === sel);
                                        if (inst && inst.faintedUntil && inst.faintedUntil > Date.now()) {
                                          return w;
                                        }
                                        const maxHp = inst ? Math.max(8, inst.level * 8 + 10) : 10;
                                        b.player = { id: sel, hp: maxHp, maxHp };
                                        b.log = [...(b.log || []), `¡Enviaste a ${inst ? inst.name : 'tu Pokémon'}!`];
                                      }
                                      return { ...w, battle: b };
                                    });
                                    if (sel) {
                                      const inst = roster.find((r) => r.id === sel);
                                      if (inst && (!inst.types || inst.types.length === 0)) {
                                        try {
                                          const types = await getPokemonTypes(inst.originalId || inst.currentId || inst.currentId);
                                          setRoster((prev) => {
                                            const copy = [...(prev || [])];
                                            const idx = copy.findIndex((c) => c.id === sel);
                                            if (idx !== -1) copy[idx] = { ...copy[idx], types };
                                            return copy;
                                          });
                                        } catch (e) { }
                                      }
                                    }
                                  }}
                                  className="battle-select"
                                  style={{ width: '100%', padding: '6px', fontSize: 12 }}
                                >
                                  <option value=''>-- Ninguno --</option>
                                  {roster.filter((r) => r.inTeam).map((r) => {
                                    const disabled = r.faintedUntil && r.faintedUntil > Date.now();
                                    return (
                                      <option key={r.id} value={r.id} disabled={disabled}>{`${r.name} (Lv ${r.level})${disabled ? ' — Debilitado' : ''}`}</option>
                                    );
                                  })}
                                </select>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                <div className="battle-actions">
                                  <button onClick={() => {
                                    if (wild.battle && wild.battle.ended && wild.battle.wild.hp <= 0) {
                                      attemptCaptureWild(wild);
                                      setTimeout(() => setWild(null), 800);
                                    } else {
                                      attemptCaptureWild(wild);
                                    }
                                  }} disabled={!!captureCooldowns[wild.id]} className="pk-btn-primary">
                                    Capturar
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: 12, background: wild.battle.wild.hp <= 0 ? '#c8e6c9' : '#ffcccc', borderRadius: 4, fontSize: 14, fontWeight: 600, color: wild.battle.wild.hp <= 0 ? '#2e7d32' : '#c62828' }}>
                              {wild.battle.wild.hp <= 0 ? '¡Victoria! Puedes capturar el Pokémon.' : 'Batalla terminada. No tienes Pokémon disponibles.'}
                            </div>
                          )}
                        </React.Fragment>
                      )}
                    </div>
                  )}

                  <h4 style={{ marginTop: 12 }}>Especies en la zona</h4>
                  <div style={{ height: 400, overflowY: 'auto', border: '2px solid #ddd', borderRadius: 8, padding: 8, background: 'rgba(255,255,255,0.95)' }}>
                    <div className='pokemonList'>
                      {zonePokemons
                        .filter((pokemon) => {
                          const zoneIndex = selectedZone.id - 1;
                          if (zoneIndex < EARLY_ZONES) return pokemon.isBase;
                          return true;
                        })
                        .map((pokemon) => {
                          const count = roster.filter((r) => r.originalId === pokemon.id).length;
                          return (
                            <div className='pokemonCard' key={pokemon.id}>
                              <img src={pokemon.image} alt={pokemon.name} />
                              <h2>{pokemon.name}</h2>
                              <p>{pokemon.isBase ? 'Primera etapa' : 'Evolución posterior'}</p>
                              <p>En tu equipo: {count}</p>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', gap: 12, borderBottom: '2px solid #ddd' }}>
                      <h4 style={{ margin: 0, paddingBottom: 12, borderBottom: '3px solid #667eea', color: '#667eea' }}>
                        Equipo {`(${roster.filter((r) => r.inTeam).length}/6)`}
                      </h4>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, marginBottom: 8 }}>
                      <label style={{ fontSize: 12 }}>Orden general:</label>
                      <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                        <option value='capturedAt'>Reciente</option>
                        <option value='level'>Nivel</option>
                        <option value='name'>Nombre</option>
                        <option value='pokedex'>N.º Pokédex</option>
                      </select>
                      <button onClick={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))} style={{ marginLeft: 8 }}>
                        {sortOrder === 'desc' ? 'Desc' : 'Asc'}
                      </button>
                    </div>
                    {roster.filter((r) => r.inTeam).length === 0 ? (
                      <p style={{ fontSize: 12, color: '#999' }}>No tienes Pokémon en el equipo.</p>
                    ) : (
                      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                        {roster.filter((r) => r.inTeam).map((r) => (
                          <div
                            key={r.id}
                            className='pokemonCard'
                            draggable
                            onDragStart={(e) => handleTeamDragStart(e, r.id)}
                            onDragOver={handleTeamDragOver}
                            onDrop={(e) => handleTeamDrop(e, r.id)}
                            onDragEnd={handleTeamDragEnd}
                            style={{
                              marginBottom: 8,
                              padding: 6,
                              cursor: wild && wild.battle && !wild.battle.ended ? 'pointer' : 'grab',
                              border: dragSourceId === r.id ? '2px dashed #2196f3' : '2px solid #667eea',
                              opacity: dragSourceId && dragSourceId === r.id ? 0.8 : 1,
                              background: '#fff'
                            }}
                            onClick={() => {
                              if (wild && wild.battle && !wild.battle.ended && !(r.faintedUntil && r.faintedUntil > Date.now())) {
                                setWild((w) => {
                                  if (!w || !w.battle) return w;
                                  const b = { ...w.battle };
                                  const maxHp = r ? Math.max(8, r.level * 8 + 10) : 10;
                                  b.player = { id: r.id, hp: maxHp, maxHp };
                                  b.log = [...(b.log || []), `Seleccionaste a ${r.name} para luchar.`];
                                  return { ...w, battle: b };
                                });
                              }
                            }}
                          >
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <img src={r.image} alt={r.name} style={{ width: 56, height: 56 }} />
                              <div style={{ flex: 1, textAlign: 'left' }}>
                                <div style={{ fontWeight: 600 }}>{r.name}</div>
                                <div style={{ fontSize: 12, color: '#444' }}>
                                  Nivel: {r.level} • XP: {r.xp}/{levelXp(r.level)}
                                  {r.faintedUntil && r.faintedUntil > now ? (
                                    <div style={{ fontSize: 11, color: '#a00' }}>Debilitado — revive en {Math.ceil((r.faintedUntil - now) / 1000)}s</div>
                                  ) : null}
                                </div>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <button onClick={(e) => { e.stopPropagation(); removeCaptured(r.id); }} style={{ fontSize: 12, padding: '4px 8px' }}>Liberar</button>
                                <button onClick={(e) => { e.stopPropagation(); toggleTeam(r.id); }} style={{ fontSize: 12, padding: '4px 8px', background: '#ff9800', color: 'white', border: 'none' }}>Sacar</button>
                                <button onClick={(e) => { e.stopPropagation(); handleEvolveInstance(r.id); }} disabled={r.level < EVOLVE_LEVEL} style={{ fontSize: 12, padding: '4px 8px' }}>
                                  Evolucionar
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', gap: 12, borderBottom: '2px solid #ddd' }}>
                      <h4 style={{ margin: 0, paddingBottom: 12, borderBottom: '3px solid #999', color: '#999' }}>
                        Inventario {`(${roster.filter((r) => !r.inTeam).length})`}
                      </h4>
                    </div>
                    {roster.filter((r) => !r.inTeam).length === 0 ? (
                      <p style={{ fontSize: 12, color: '#999', marginTop: 12 }}>No tienes Pokémon en el inventario.</p>
                    ) : (
                      <React.Fragment>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
                          <input placeholder='Filtrar por nombre...' value={invFilterText} onChange={(e) => setInvFilterText(e.target.value)} style={{ flex: 1, padding: '6px', fontSize: 13 }} />
                          <select value={invFilterType} onChange={(e) => setInvFilterType(e.target.value)} style={{ padding: '6px', fontSize: 13 }}>
                            <option value=''>Todos los tipos</option>
                            {inventoryTypes.map((t) => (<option key={t} value={t}>{t}</option>))}
                          </select>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                          <label style={{ fontSize: 12 }}>Ordenar por:</label>
                          <select value={invSortKey} onChange={(e) => setInvSortKey(e.target.value)}>
                            <option value='capturedAt'>Reciente</option>
                            <option value='level'>Nivel</option>
                            <option value='name'>Nombre</option>
                            <option value='pokedex'>N.º Pokédex</option>
                          </select>
                          <button onClick={() => setInvSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))} style={{ marginLeft: 8 }}>
                            {invSortOrder === 'desc' ? 'Desc' : 'Asc'}
                          </button>
                        </div>
                        <div style={{ maxHeight: 300, overflowY: 'auto', marginTop: 12 }}>
                          {sortedInventory.map((r) => (
                            <div key={r.id} className='pokemonCard' style={{ marginBottom: 8, padding: 6 }}>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <img src={r.image} alt={r.name} style={{ width: 56, height: 56 }} />
                                <div style={{ flex: 1, textAlign: 'left' }}>
                                  <div style={{ fontWeight: 600 }}>{r.name}</div>
                                  <div style={{ fontSize: 12, color: '#444' }}>
                                    Nivel: {r.level}
                                    {r.faintedUntil && r.faintedUntil > now ? (
                                      <div style={{ fontSize: 11, color: '#a00' }}>Debilitado — revive en {Math.ceil((r.faintedUntil - now) / 1000)}s</div>
                                    ) : null}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <button onClick={() => { removeCaptured(r.id); }} style={{ fontSize: 12, padding: '4px 8px' }}>Liberar</button>
                                  <button onClick={() => { toggleTeam(r.id); }} style={{ fontSize: 12, padding: '4px 8px', background: '#4caf50', color: 'white', border: 'none' }}>Añadir</button>
                                  <button onClick={() => { handleEvolveInstance(r.id); }} disabled={r.level < EVOLVE_LEVEL} style={{ fontSize: 12, padding: '4px 8px' }}>
                                    Evolucionar
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </React.Fragment>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p>Selecciona una zona para ver los pokemons.</p>
        )}
      </div>
    </div>
  );
}