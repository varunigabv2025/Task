import {defineConfig} from '@playwright/test'
export default defineConfig({
  testMatch:'**/ui.spec.ts',
  use:{baseURL:'http://localhost:3000'},
  webServer:{command:'npm start',url:'http://localhost:3000/request-service',timeout:60000}
})
