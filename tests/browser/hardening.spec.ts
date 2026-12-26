import {test,expect} from './fixtures';
test('dashboard scanner navigation loads a fresh document with camera permission',async({page,api})=>{
 api.role='president';
 const initial=await page.goto('/dashboard');
 expect(initial?.headers()['permissions-policy']).toContain('camera=()');
 await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
 const scanner=page.locator('a[href="/scanner"]').first();
 await expect(scanner).toBeAttached();
 const navigation=page.waitForResponse(r=>r.request().resourceType()==='document'&&r.url().endsWith('/scanner'));
 await scanner.evaluate(a=>(a as HTMLAnchorElement).click());
 expect((await navigation).headers()['permissions-policy']).toContain('camera=(self)');
});
test('public event HTML, metadata, sitemap, 404 and enforced CSP',async({request})=>{
 const response=await request.get('/events/robotics-lab');
 const html=await response.text();
 expect(response.status()).toBe(200);
 expect(html).toContain('Robotics lab | CSI GCET SB');
 expect(html).toContain('Build and test a small robot.');
 expect(html).not.toContain('private-marker');
 expect(html).toContain('"@type":"Event"');
 const policy=response.headers()['content-security-policy'];
 expect(policy).toContain('nonce-');
 expect(policy?.match(/script-src [^;]+/)?.[0]).not.toContain('unsafe-inline');
 expect((await request.get('/events')).headers()['content-security-policy']).not.toEqual(policy);
 expect(await (await request.get('/sitemap.xml')).text()).toContain('/events/robotics-lab');
 expect((await request.get('/events/missing-event')).status()).toBe(404);
 expect((await request.post('/csp-report',{headers:{'Content-Type':'application/csp-report'},data:'{}'})).status()).toBe(204);
});