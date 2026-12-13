import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProfileAvatar from '../components/ProfileAvatar'
import type { User } from '../types'

const account: User = {
  id: 1,
  email: 'customer@example.com',
  role: 'customer',
}

describe('ProfileAvatar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('displays five default avatar choices', async () => {
    const user = userEvent.setup()

    render(<ProfileAvatar user={account} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Edit profile picture',
      })
    )

    expect(
      screen.getAllByRole('button', {
        name: /Select avatar/,
      })
    ).toHaveLength(5)
  })

  it('saves the chosen avatar', async () => {
    const user = userEvent.setup()

    render(<ProfileAvatar user={account} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Edit profile picture',
      })
    )

    await user.click(
      screen.getByRole('button', { name: 'Select avatar 3' })
    )

    await user.click(
      screen.getByRole('button', { name: 'Save changes' })
    )

    expect(localStorage.getItem('inline_avatar_1'))
      .toBe('/avatars/avatar-3.svg')

    expect(screen.getByAltText('Your profile'))
      .toHaveAttribute('src', '/avatars/avatar-3.svg')
  })

  it('restores the saved avatar after remounting', () => {
    localStorage.setItem(
      'inline_avatar_1',
      '/avatars/avatar-4.svg'
    )

    render(<ProfileAvatar user={account} />)

    expect(screen.getByAltText('Your profile'))
      .toHaveAttribute('src', '/avatars/avatar-4.svg')
  })

  it('isolates avatar preferences between accounts', () => {
    localStorage.setItem(
      'inline_avatar_1',
      '/avatars/avatar-4.svg'
    )

    render(
      <ProfileAvatar
        user={{
          ...account,
          id: 2,
          email: 'another@example.com',
        }}
      />
    )

    expect(screen.getByAltText('Your profile'))
      .toHaveAttribute('src', '/avatars/avatar-1.svg')
  })

  it('does not save cancelled changes', async () => {
    const user = userEvent.setup()

    render(<ProfileAvatar user={account} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Edit profile picture',
      })
    )

    await user.click(
      screen.getByRole('button', { name: 'Select avatar 5' })
    )

    await user.click(
      screen.getByRole('button', { name: 'Cancel' })
    )

    expect(localStorage.getItem('inline_avatar_1')).toBeNull()
  })
})

