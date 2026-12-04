import '@testing-library/jest-dom'
import { vi } from 'vitest'
import React from 'react'

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
    dismiss: vi.fn(),
  },
  Toaster: () => React.createElement('div', null),
}))

// Mock react-router-dom - define mocks inline
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useLocation: () => ({ pathname: '/dashboard' }),
    NavLink: ({ children, to, ...props }) =>
      React.createElement('a', { href: to, ...props }, children),
    Outlet: () => null,
    Link: ({ children, to, ...props }) =>
      React.createElement('a', { href: to, ...props }, children),
  }
})

// Mock AuthContext
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'testuser', role: 'ADMIN' },
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    token: 'fake-token',
  }),
  AuthProvider: ({ children }) => children,
}))

// Mock axiosClient
vi.mock('../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}))

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

// Mock window.dispatchEvent
window.dispatchEvent = vi.fn()