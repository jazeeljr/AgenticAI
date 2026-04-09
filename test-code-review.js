// test-code-review.js
// Sample code with intentional issues for AI code review

function calculateTotal(items) {
  var total = 0;  // Using var instead of const/let
  for (var i = 0; i < items.length; i++) {
    total = total + items[i];
  }
  return total;
}

function getUserData(userId) {
  const sql = "SELECT * FROM users WHERE id = " + userId;  // SQL injection vulnerability
  return database.query(sql);
}

function processData(data) {
  if (data != null) {  // Using != instead of !==
    return data.trim().toUpperCase();
  }
}

module.exports = { calculateTotal, getUserData, processData };
