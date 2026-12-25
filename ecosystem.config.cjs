module.exports = {
  apps: [
    {
      name: "sau-portal",
      script: "server/index.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        HOST: "0.0.0.0",
        PORT: 5000,
      },
    },
  ],
};
