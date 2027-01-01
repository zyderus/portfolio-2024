import { chain } from './middlewares/chain';
import { i18nMiddleware } from './middlewares/i18nMiddleware';

const middlewares = [i18nMiddleware];

export default chain(middlewares);

export const config = {
  matcher: [
    '/((?!_next/static|.*svg|.*png|.*jpg|.*jpeg|.*gif|.*webp|.*pdf|.*xml|.*txt|/image|favicon.ico).*)',
  ],
};
