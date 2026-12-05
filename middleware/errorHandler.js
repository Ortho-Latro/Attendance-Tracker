const errorMiddleware = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    console.error(err);

    return res.status(stausCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal sever error"
            : err.message 
    });
};

export default errorMiddleware; 