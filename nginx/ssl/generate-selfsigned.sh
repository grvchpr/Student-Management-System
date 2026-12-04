#!/bin/bash
# Generate self-signed SSL certificate for development
# For production, use Let's Encrypt or a proper CA-signed certificate

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx.key \
  -out nginx.crt \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"

echo "Self-signed certificate generated: nginx.crt and nginx.key"
echo "For production, replace with certificates from Let's Encrypt or your CA."