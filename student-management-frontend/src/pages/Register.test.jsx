import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Register from './Register'

vi.mock('../api/authApi', () => ({
  registerUser: vi.fn(),
}))

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}))

vi.mock('react-hook-form', async () => {
  const actual = await vi.importActual('react-hook-form')
  return {
    ...actual,
    useForm: () => ({
      register: vi.fn(),
      handleSubmit: (fn) => (e) => { e.preventDefault(); fn({ username: 'test', password: 'Password123!', confirmPassword: 'Password123!' }); },
      formState: { errors: {} },
      reset: vi.fn(),
      watch: vi.fn(() => ''),
    }),
    useWatch: vi.fn(() => ''),
  }
})

vi.mock('../utils/validationSchemas', async () => {
  const actual = await vi.importActual('../utils/validationSchemas')
  return {
    ...actual,
    calculatePasswordStrength: vi.fn(() => ({ score: 0, label: '', color: '' })),
  }
})

const renderRegister = () => {
  return render(
    <BrowserRouter>
      <Register />
    </BrowserRouter>
  )
}

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders registration form with username, password, and confirm password fields', () => {
    renderRegister()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument()
  })

  it('shows link to login page', () => {
    renderRegister()
    expect(screen.getByRole('link', { name: /login/i })).toBeInTheDocument()
  })
})