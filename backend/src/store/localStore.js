import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import {
  AESTHETICS,
  CATEGORIES,
  COLLECTIONS,
  MOODBOARD_GALLERY,
  PRODUCTS,
} from '../data/seedData.js';
import { makeId } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../.data');
const DATA_FILE = path.join(DATA_DIR, 'vybly-local-store.json');

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createInitialState() {
  const demoUserId = 'usr_demo_vybly';
  const now = new Date().toISOString();

  return {
    users: [
      {
        id: demoUserId,
        email: 'demo@vybly.app',
        password_hash: hashPassword('vybly123'),
        display_name: 'Aria Vibe',
        avatar_url: '',
        bio: 'Curating soft light, cozy desks, and electric late-night playlists.',
        preferred_budget: 120,
        preferred_categories: ['lighting', 'desk-setup', 'audio'],
        active_blend: [
          { slug: 'cozy', percentage: 50 },
          { slug: 'futuristic', percentage: 30 },
          { slug: 'minimalist', percentage: 20 },
        ],
        created_at: now,
        updated_at: now,
      },
    ],
    favorites: [
      { id: makeId('fav'), user_id: demoUserId, product_id: 'prod-01', created_at: now },
      { id: makeId('fav'), user_id: demoUserId, product_id: 'prod-19', created_at: now },
      { id: makeId('fav'), user_id: demoUserId, product_id: 'prod-21', created_at: now },
    ],
    carts: [
      {
        id: 'cart_demo_vybly',
        user_id: demoUserId,
        budget: 120,
        created_at: now,
        updated_at: now,
      },
    ],
    cart_items: [
      {
        id: makeId('ci'),
        cart_id: 'cart_demo_vybly',
        product_id: 'prod-01',
        quantity: 1,
        is_locked: true,
        slot_type: 'lamp',
        added_at: now,
      },
      {
        id: makeId('ci'),
        cart_id: 'cart_demo_vybly',
        product_id: 'prod-11',
        quantity: 1,
        is_locked: false,
        slot_type: 'mat',
        added_at: now,
      },
      {
        id: makeId('ci'),
        cart_id: 'cart_demo_vybly',
        product_id: 'prod-29',
        quantity: 1,
        is_locked: false,
        slot_type: 'accessory',
        added_at: now,
      },
    ],
    vibe_blends: [
      {
        id: makeId('vb'),
        user_id: demoUserId,
        name: 'Warm Cloud Study',
        blend: [
          { slug: 'cozy', percentage: 55 },
          { slug: 'minimalist', percentage: 25 },
          { slug: 'scandinavian', percentage: 20 },
        ],
        accent_gradient: 'linear-gradient(135deg, #FED7AA 0%, #E2E8F0 55%, #E0F2FE 100%)',
        created_at: now,
      },
      {
        id: makeId('vb'),
        user_id: demoUserId,
        name: 'Pastel Cyber Lounge',
        blend: [
          { slug: 'cyberpunk', percentage: 45 },
          { slug: 'soft-girl', percentage: 35 },
          { slug: 'futuristic', percentage: 20 },
        ],
        accent_gradient: 'linear-gradient(135deg, #38BDF8 0%, #C084FC 50%, #F9A8D4 100%)',
        created_at: now,
      },
    ],
    moodboards: [
      {
        id: makeId('mb'),
        user_id: demoUserId,
        title: 'Sunday Glow Desk',
        description: 'Warm amber accents softened with opal glass and lavender cloud tones.',
        cards: [MOODBOARD_GALLERY[1], MOODBOARD_GALLERY[3], MOODBOARD_GALLERY[0]],
        palette: ['#E9D5FF', '#FED7AA', '#FDE68A', '#A7F3D0'],
        storage_paths: [],
        created_at: now,
        updated_at: now,
      },
    ],
    collections: [],
    collection_products: [],
    saved_collections: [
      {
        id: makeId('sc'),
        user_id: demoUserId,
        collection_id: 'col-cozy-study-night',
        created_at: now,
      },
    ],
    discovery_feedback: [],
  };
}

function clone(val) {
  return JSON.parse(JSON.stringify(val));
}

class LocalStore {
  constructor() {
    this.categories = clone(CATEGORIES);
    this.aesthetics = clone(AESTHETICS);
    this.products = clone(PRODUCTS);
    this.curatedCollections = clone(COLLECTIONS);
    this.moodboardGallery = clone(MOODBOARD_GALLERY);
    this.state = this.loadState();
  }

  loadState() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users)) {
          return { ...createInitialState(), ...parsed };
        }
      }
    } catch {
      // Fallback to fresh seed state on read error
    }
    const fresh = createInitialState();
    this.persist(fresh);
    return fresh;
  }

  persist(nextState = this.state) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf8');
    } catch {
      // Keep running in memory if disk write fails
    }
  }

  save() {
    this.persist(this.state);
  }
}

export const localStore = new LocalStore();
