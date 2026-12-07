import mongoose from 'mongoose';

const studentCounterSchema = new mongoose.Schema({
    _id: {
        type: String,
        required: true   
    },
    sequence: {
        type: Number,
        default: 0
    }
});

const studentCounter = mongoose.model('studentCounter', studentCounterSchema);
export default studentCounter;
