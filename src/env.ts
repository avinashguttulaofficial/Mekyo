// This file must be the FIRST import in server.ts so that dotenv is loaded
// before any other module reads process.env at module-level.
import dotenv from 'dotenv';
dotenv.config();
