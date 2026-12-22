/** Prostredie buildu: "uat" (predvolené) alebo "production". Nastavuje workflow cez DEPLOY_ENV. */
export const deployEnv: 'uat' | 'production' =
  process.env.DEPLOY_ENV === 'production' ? 'production' : 'uat';

export const isUat = deployEnv === 'uat';
