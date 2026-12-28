class DomainError extends Error {
    constructor(message, code) {
        super(message);
        this.name = this.constructor.name;
        this.code = code;
    }
}

class ValidationError extends DomainError {
    constructor(message) {
        super(message, 'VALIDATION_ERROR');
    }
}

class UnauthorizedError extends DomainError {
    constructor(message) {
        super(message, 'UNAUTHORIZED');
    }
}

class NotFoundError extends DomainError {
    constructor(message) {
        super(message, 'NOT_FOUND');
    }
}

class ConflictError extends DomainError {
    constructor(message) {
        super(message, 'CONFLICT');
    }
}

module.exports = {
    DomainError,
    ValidationError,
    UnauthorizedError,
    NotFoundError,
    ConflictError
};
