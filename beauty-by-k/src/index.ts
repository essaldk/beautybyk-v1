import { createMedusaApp } from "@medusajs/framework"
import { loadConfig } from "@medusajs/framework/utils"

const main = async () => {
  const config = loadConfig()
  const app = await createMedusaApp(config)
  
  await app.start()
}

main().catch((err) => {
  console.error("Error starting Medusa app:", err)
  process.exit(1)
})

