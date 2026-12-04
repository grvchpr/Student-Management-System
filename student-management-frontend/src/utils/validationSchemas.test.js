import { describe, it, expect } from 'vitest'
import { loginSchema, registerSchema, studentSchema, courseSchema, enrollmentSchema, changePasswordSchema, calculatePasswordStrength } from './validationSchemas'

describe('Validation Schemas', () => {
  describe('loginSchema', () => {
    it('validates valid username and password', () => {
      const result = loginSchema.safeParse({ username: 'testuser', password: 'password123' })
      expect(result.success).toBe(true)
    })

    it('rejects empty username', () => {
      const result = loginSchema.safeParse({ username: '', password: 'password123' })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Username is required')
    })

    it('rejects empty password', () => {
      const result = loginSchema.safeParse({ username: 'testuser', password: '' })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Password is required')
    })
  })

  describe('registerSchema', () => {
    it('validates valid registration data', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      })
      expect(result.success).toBe(true)
    })

    it('rejects username shorter than 3 characters', () => {
      const result = registerSchema.safeParse({
        username: 'ab',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Username must be at least 3 characters')
    })

    it('rejects password without uppercase', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'password123!',
        confirmPassword: 'password123!',
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Password must contain uppercase, lowercase, number, and special character')
    })

    it('rejects password without lowercase', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'PASSWORD123!',
        confirmPassword: 'PASSWORD123!',
      })
      expect(result.success).toBe(false)
    })

    it('rejects password without number', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'Passwordabc!',
        confirmPassword: 'Passwordabc!',
      })
      expect(result.success).toBe(false)
    })

    it('rejects password without special character', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      expect(result.success).toBe(false)
    })

    it('rejects mismatched passwords', () => {
      const result = registerSchema.safeParse({
        username: 'testuser',
        password: 'Password123!',
        confirmPassword: 'Different123!',
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Passwords do not match')
      expect(result.error.errors[0].path).toEqual(['confirmPassword'])
    })
  })

  describe('studentSchema', () => {
    it('validates valid student data', () => {
      const result = studentSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '1234567890',
        dateOfBirth: '2000-01-01',
        address: '123 Main St',
      })
      expect(result.success).toBe(true)
    })

    it('rejects invalid email', () => {
      const result = studentSchema.safeParse({
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid-email',
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Invalid email address')
    })

    it('rejects missing required fields', () => {
      const result = studentSchema.safeParse({})
      expect(result.success).toBe(false)
      expect(result.error.errors.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('courseSchema', () => {
    it('validates valid course data', () => {
      const result = courseSchema.safeParse({
        name: 'Java Full Stack',
        code: 'JFS001',
        description: 'Learn Java',
        credits: 6,
      })
      expect(result.success).toBe(true)
    })

    it('rejects credits out of range', () => {
      const result = courseSchema.safeParse({
        name: 'Test',
        code: 'T001',
        credits: 15,
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toContain('less than or equal to 10')
    })
  })

  describe('enrollmentSchema', () => {
    it('validates valid enrollment data', () => {
      const result = enrollmentSchema.safeParse({
        studentId: '1',
        courseId: '2',
      })
      expect(result.success).toBe(true)
    })

    it('rejects missing studentId', () => {
      const result = enrollmentSchema.safeParse({ courseId: '2' })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Required')
    })
  })

  describe('changePasswordSchema', () => {
    it('validates valid password change data', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'NewPassword123!',
      })
      expect(result.success).toBe(true)
    })

    it('rejects mismatched new passwords', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'Different123!',
      })
      expect(result.success).toBe(false)
      expect(result.error.errors[0].message).toBe('Passwords do not match')
      expect(result.error.errors[0].path).toEqual(['confirmPassword'])
    })

    it('rejects new password without special character', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      })
      expect(result.success).toBe(false)
    })
  })

  describe('calculatePasswordStrength', () => {
    it('returns null for empty password', () => {
      expect(calculatePasswordStrength('')).toBeNull()
      expect(calculatePasswordStrength(null)).toBeNull()
    })

    it('returns Weak for short password', () => {
      const result = calculatePasswordStrength('abc')
      expect(result.score).toBeLessThanOrEqual(2)
      expect(result.label).toBe('Weak')
      expect(result.color).toBe('bg-red-500')
    })

    it('returns Strong for complex password', () => {
      const result = calculatePasswordStrength('Password123!')
      expect(result.score).toBe(5)
      expect(result.label).toBe('Strong')
      expect(result.color).toBe('bg-green-500')
    })

    it('returns Strong for password with 4 criteria', () => {
      const result = calculatePasswordStrength('Pass123!')
      expect(result.score).toBe(5)
      expect(result.label).toBe('Strong')
    })

    it('returns Good for password with 3 criteria', () => {
      const result = calculatePasswordStrength('Password1')
      expect(result.score).toBe(4)
      expect(result.label).toBe('Good')
    })
  })
})