import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { AGENT_REPLY, FIXTURES_DIR, OUTBOX_DIR, READER, RECAP } from '../e2e.constants.mjs'

const EMAIL = READER.email
const PASSWORD = 'correct-horse-battery'

async function emailedLink(to: string): Promise<string> {
  let link: string | undefined

  await expect
    .poll(() => {
      const emails = readdirSync(OUTBOX_DIR)
        .sort()
        .map((file) => JSON.parse(readFileSync(join(OUTBOX_DIR, file), 'utf8')) as { to: string | string[]; text: string })
        .filter((email) => [email.to].flat().includes(to))

      link = emails.at(-1)?.text.match(/https?:\/\/\S+/)?.[0]
      return link
    })
    .toBeTruthy()

  return link as string
}

test('a new reader signs up, adds a book, finishes a chapter, reads its recap and chats about it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'Create an account' }).click()

  await page.getByLabel('Name').fill('Ada Obi')
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirm password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  // Verifying signs the new reader in and sends them to onboarding.
  await page.goto(await emailedLink(EMAIL))

  await expect(page.getByRole('heading', { name: "Lately, I’ve been reading…" })).toBeVisible()
  const continueButton = page.getByRole('button', { name: 'Continue' })
  await expect(continueButton).toBeDisabled()
  await page.getByRole('button', { name: 'Romance' }).click()
  await page.getByRole('button', { name: 'Mysteries' }).click()
  await page.getByRole('radio', { name: 'Thoughtful' }).click()
  await continueButton.click()
  await expect(page.getByRole('heading', { name: "You're in, Ada." })).toBeVisible()

  await page.waitForURL('**/add-book')
  await expect(page.getByRole('heading', { name: 'What are we gisting about?' })).toBeVisible()

  await page.locator('input[type="file"]').setInputFiles(join(FIXTURES_DIR, 'harbour-keeper.epub'))
  await page.getByRole('button', { name: 'Add to my shelf' }).click()
  await expect(page.getByRole('heading', { name: 'The Harbour Keeper' })).toBeVisible()

  await page.getByRole('button', { name: 'I’ve finished chapter 1' }).click()
  const joinButton = page.getByRole('button', { name: 'Join the chat' })
  await expect(joinButton).toBeEnabled({ timeout: 15_000 })

  await expect(page.getByText(RECAP.messages[0].text)).toBeVisible()
  await expect(page.getByText('Old Tom deleted 2 messages')).toBeVisible()

  await joinButton.click()
  await expect(page.getByText('Let’s talk about chapter 1')).toBeVisible()
  await expect(page.getByText(AGENT_REPLY)).toBeVisible()

  await page.goto('/sessions')
  await expect(page.getByRole('list', { name: 'Chats' }).getByText(AGENT_REPLY)).toBeVisible()
})
