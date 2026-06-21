import { expect, test, type Page } from "@playwright/test"

function collectRuntimeErrors(page: Page) {
  const errors: string[] = []

  page.on("pageerror", (error) => {
    errors.push(error.message)
  })

  page.on("console", (message) => {
    if (message.type() === "error") {
      const text = message.text()

      if (!text.includes("/_next/webpack-hmr")) {
        errors.push(text)
      }
    }
  })

  return errors
}

const testPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8DwnwEJMDGgAcQAAwA6PQQD4XwzVwAAAABJRU5ErkJggg==",
  "base64"
)

test("ASCII playground renders a canvas without runtime errors", async ({
  page,
}) => {
  const errors = collectRuntimeErrors(page)

  await page.goto("/")

  const canvas = page.locator(".ascii-media-canvas canvas")
  await expect(canvas).toBeVisible()
  await expect(page.locator(".stage-title strong")).toHaveText("Demo torus knot")

  const box = await canvas.boundingBox()
  expect(box?.width).toBeGreaterThan(0)
  expect(box?.height).toBeGreaterThan(0)
  await expect(page.locator(".ascii-render")).toHaveAttribute(
    "data-ascii-preset",
    "playground"
  )

  expect(errors).toEqual([])
})

test("playground accepts a static image upload", async ({ page }) => {
  const errors = collectRuntimeErrors(page)

  await page.goto("/")

  await page.evaluate((bytes) => {
    const file = new File([new Uint8Array(bytes)], "ascii-smoke.png", {
      type: "image/png",
    })
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(file)
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')

    if (!input) {
      throw new Error("Upload input was not found")
    }

    Object.defineProperty(input, "files", {
      configurable: true,
      value: dataTransfer.files,
    })
    input.dispatchEvent(new Event("input", { bubbles: true }))
    input.dispatchEvent(new Event("change", { bubbles: true }))
  }, Array.from(testPng))

  await expect(page.locator(".stage-title strong")).toHaveText("ascii-smoke.png")
  await expect(page.locator(".ascii-render")).toHaveAttribute(
    "data-ascii-mode",
    "2d"
  )
  await expect(page.locator(".ascii-render")).toHaveAttribute(
    "data-ascii-controls",
    "disabled"
  )
  await expect(page.locator(".ascii-render")).toHaveAttribute(
    "data-ascii-error",
    "false"
  )

  expect(errors).toEqual([])
})

test("reusable API renders two independent 2D instances", async ({ page }) => {
  const errors = collectRuntimeErrors(page)

  await page.goto("/ascii-test")

  const instances = page.locator(".ascii-test-instance")
  await expect(instances).toHaveCount(3)
  await expect(page.locator(".ascii-test-2d-a")).toHaveAttribute(
    "data-ascii-mode",
    "2d"
  )
  await expect(page.locator(".ascii-test-2d-b")).toHaveAttribute(
    "data-ascii-mode",
    "2d"
  )
  await expect(page.locator(".ascii-test-2d-a")).toHaveAttribute(
    "data-ascii-controls",
    "disabled"
  )
  await expect(page.locator(".ascii-test-2d-b")).toHaveAttribute(
    "data-ascii-controls",
    "disabled"
  )

  const canvases = page.locator(".ascii-test-instance canvas")
  await expect(canvases).toHaveCount(3)

  expect(errors).toEqual([])
})

test("3D mode keeps controls while failed media shows error state", async ({
  page,
}) => {
  const errors = collectRuntimeErrors(page)

  await page.goto("/ascii-test")

  await expect(page.locator(".ascii-test-3d")).toHaveAttribute(
    "data-ascii-mode",
    "3d"
  )
  await expect(page.locator(".ascii-test-3d")).toHaveAttribute(
    "data-ascii-controls",
    "enabled"
  )

  await page.goto("/ascii-error-test")

  await expect(page.locator(".ascii-test-error")).toHaveAttribute(
    "data-ascii-error",
    "true"
  )

  expect(
    errors.filter((error) => !error.includes("net::ERR_INVALID_URL"))
  ).toEqual([])
})
