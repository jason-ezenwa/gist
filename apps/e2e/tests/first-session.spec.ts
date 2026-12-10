import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { AGENT_REPLY, NOTE, OUTBOX_DIR } from '../e2e.constants.mjs'

const EMAIL = 'ada@example.com'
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

test('a new visitor signs up, verifies, sets up a profile and gets an agent reply', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Get started' }).click()

  await page.getByLabel('Name').fill('Ada Obi')
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirm password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  // Verifying signs the new user in and sends them to onboarding.
  await page.goto(await emailedLink(EMAIL))

  await expect(page.getByRole('heading', { name: 'Set up your profile' })).toBeVisible()
  await page.getByLabel('What do you do?').fill('Product designer')
  await page.getByRole('combobox', { name: 'How experienced are you?' }).click()
  await page.getByRole('option', { name: 'Experienced' }).click()
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expect(page.getByRole('heading', { name: "You're in, Ada." })).toBeVisible()

  await page.waitForURL('**/home')
  await page.getByLabel('Message').fill('Save me a note with two dinner ideas.')
  await page.getByRole('button', { name: 'Start' }).click()

  await page.waitForURL('**/sessions/*')
  await expect(page.getByText(AGENT_REPLY)).toBeVisible()
  await expect(page.getByText('Saved a note')).toBeVisible()

  await page.getByRole('button', { name: `Open note: ${NOTE.name}` }).first().click()
  await expect(page.getByText(NOTE.body)).toBeVisible()
})
