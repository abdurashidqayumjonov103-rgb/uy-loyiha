import { setup } from '../../server/tolov.js';

export const onRequestPost = ({ request, env }) => setup(request, env);
