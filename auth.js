// auth.js - simple client-side auth (for demo only)

function redirectToHomeIfLogged(){
  const user = JSON.parse(localStorage.getItem('loggedInUser') || 'null');
  if(user){
    window.location.href = 'restaurants.html';
  }
}

// Signup page logic
if(document.getElementById('signupBtn')){
  redirectToHomeIfLogged();
  document.getElementById('signupBtn').addEventListener('click', ()=>{
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const pass = document.getElementById('signupPass').value.trim();
    if(!name || !email || !pass) return alert('Please fill all fields');
    const users = JSON.parse(localStorage.getItem('ff_users') || '[]');
    if(users.find(u=>u.email === email)) return alert('Email already used');
    users.push({ name, email, pass });
    localStorage.setItem('ff_users', JSON.stringify(users));
    alert('Account created — please login');
    window.location.href = 'login.html';
  });
}

// Login page logic
if(document.getElementById('loginBtn')){
  redirectToHomeIfLogged();
  document.getElementById('loginBtn').addEventListener('click', ()=>{
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value.trim();
    const users = JSON.parse(localStorage.getItem('ff_users') || '[]');
    const user = users.find(u=>u.email === email && u.pass === pass);
    if(!user) return alert('Invalid credentials');
    localStorage.setItem('loggedInUser', JSON.stringify(user));
    window.location.href = 'restaurants.html';
  });
}
