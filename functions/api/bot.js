import { button } from '../../server/tolov.js';

export const onRequestPost = ({ request, env }) => button(request, env);
