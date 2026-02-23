import jwt from 'jsonwebtoken';

/**
 * Express middleware: verifies JWT and attaches decoded payload to req.user
 */
export function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = header.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

/**
 * Express middleware: requires the user to be a creator
 */
export function creatorOnly(req, res, next) {
    if (req.user?.role !== 'creator') {
        return res.status(403).json({ error: 'Creator access required' });
    }
    next();
}

/**
 * Socket.IO middleware: verifies JWT from handshake auth
 */
export function socketAuthMiddleware(socket, next) {
    const token = socket.handshake.auth?.token;
    if (!token) {
        return next(new Error('Authentication required'));
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
    } catch (err) {
        return next(new Error('Invalid or expired token'));
    }
}
