/**

 * Socket service for handling WebSocket communications

 */



/**

 * Emit status updates to connected clients

 * @param {Object} io - Socket.io instance

 * @param {String} message - Status message

 * @param {Number|null} percent - Progress percentage (0-100)

 */

function emitStatus(io, message, percent = null) {

    const statusData = { message };

    if (percent !== null) {

      statusData.percent = percent;

    }

    io.emit('status', statusData);

  }

  

  module.exports = { emitStatus };