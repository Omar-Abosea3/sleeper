import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodeExternals from 'webpack-node-externals';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const allowList = [/@rspack\/core\/hot\/poll/];
export default {
  target: 'node',

  experiments: {
    outputModule: true,
  },

  externalsPresets: {
    node: true,
  },

  output: {
    path: path.resolve(__dirname, 'dist/apps/reservations'),
    filename: 'main.js',
    module: true,
    clean: false,
  },

  // externals: [
  //   nodeExternals({
  //     importType: 'module',
  //     allowlist:allowList,
  //   }),
  //   nodeExternals({
  //     modulesDir: path.resolve(__dirname, 'apps/auth/node_modules'),
  //     importType: 'module',
  //     allowlist:allowList,
  //   }),
  //   nodeExternals({
  //     modulesDir: path.resolve(__dirname, 'apps/notifications/node_modules'),
  //     importType: 'module',
  //     allowlist:allowList,
  //   }),
  //   nodeExternals({
  //     modulesDir: path.resolve(__dirname, 'apps/payments/node_modules'),
  //     importType: 'module',
  //     allowlist:allowList,
  //   }),
  // ],
  externalsType: 'module',

  externals: ({ request }, callback) => {
    if (!request) {
      return callback();
    }

    // Keep local project imports bundled
    if (
      request.startsWith('.') ||
      path.isAbsolute(request) ||
      request === '@app/common' ||
      request.startsWith('@app/common/')
    ) {
      return callback();
    }

    // Externalize npm packages and Node.js built-ins
    return callback(null, request);
  },
};
