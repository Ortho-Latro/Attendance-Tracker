const errorMiddleware = (err, req, res, next) => {
    console.error(err);

    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || 'Internal server error';

    //MongoDB duplicate key error
    if (err.code === 11000) {
        statusCode = 409;
        message = 'A record with this information already exists.'; 
    }

    //Mongoose validation error
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Invalide data provided.';
    }

    //Mongoose invalid objectId
    if (err.name === 'CastError') {
        statusCode = 409;
        message = 'Invalid resource Identifier.';
    }

    //Hide internal error details from clients 
    if (statusCode >= 500) {
        message = 'Internal server error.';
    }

    return res.status(statusCode).json({
        success: false,
        message 
    });
};


export default errorMiddleware; 