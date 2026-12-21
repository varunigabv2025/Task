import {test,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'

test('protected endpoints, polling across tabs and persistence in a fresh process',async({page,context,request})=>{
  expect(process.env.ALLOW_TEST_DB).toBe('yes-reset')
  expect(new URL(process.env.DATABASE_URL!).pathname).toBe('/prowider_test')
  for(const url of ['/api/test-tools','/api/subscribe']) expect((await request.post(url)).status()).toBe(401)
  expect((await request.get('/api/providers')).status()).toBe(401)
  await page.goto('/dashboard')
  await page.getByLabel('Access key').fill(process.env.ADMIN_KEY!)
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByText('No matching leads.')).toBeVisible()
  const customer=await context.newPage()
  await customer.goto('/request-service')
  await customer.getByLabel('Customer name').fill('Polling sample')
  await customer.getByLabel('Mobile number').fill('+91 90000 00009')
  await customer.getByLabel('City').fill('Chennai')
  await customer.getByLabel('Service type').selectOption('1')
  await customer.getByLabel('Requirement').fill('Synthetic moving request')
  await customer.getByRole('button',{name:'Submit request'}).click()
  await expect(customer.getByRole('status')).toContainText('matched')
  await expect(page.getByText('Polling sample')).toBeVisible({timeout:10000})
  execFileSync(process.execPath,['-e',`
    const db=new (require('@prisma/client').PrismaClient)()
    db.assignment.count({where:{lead:{mobile:'9000000009'}}}).then(n=>{if(n!==3) process.exitCode=1}).finally(()=>db.$disconnect())
  `])
})
