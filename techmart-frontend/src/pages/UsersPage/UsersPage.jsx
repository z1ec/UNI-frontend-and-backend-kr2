import React, { useState, useEffect } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './UsersPage.scss';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'user'
  });
  
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Проверка прав доступа
  useEffect(() => {
    if (user && user.role !== 'admin') {
      alert('Доступ запрещен. Только для администраторов.');
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadUsers();
    }
  }, [user]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Ошибка загрузки пользователей:', err);
      alert('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setFormData({
      email: userToEdit.email,
      first_name: userToEdit.first_name,
      last_name: userToEdit.last_name,
      role: userToEdit.role
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingUser(null);
    setFormData({
      email: '',
      first_name: '',
      last_name: '',
      role: 'user'
    });
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await api.updateUser(editingUser.id, formData);
      alert('Пользователь успешно обновлен');
      closeModal();
      loadUsers();
    } catch (err) {
      console.error('Ошибка обновления:', err);
      alert('Ошибка обновления пользователя');
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (userEmail === user?.email) {
      alert('Вы не можете удалить самого себя');
      return;
    }
    
    const confirm = window.confirm(`Удалить пользователя ${userEmail}?`);
    if (!confirm) return;

    try {
      await api.deleteUser(userId);
      alert('Пользователь удален');
      loadUsers();
    } catch (err) {
      console.error('Ошибка удаления:', err);
      alert('Ошибка удаления пользователя');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (user?.role !== 'admin') {
    return null;
  }

  return (
    <div className="page users-page">
      <header className="header">
        <div className="header__inner">
          <div className="brand">ТехноМаркет - Админ панель</div>
          <div className="header__right">
            <div className="user-info">
              <span className="user-email">{user?.email}</span>
              <span className="user-role">({user?.role})</span>
              <button className="logout-btn" onClick={handleLogout}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="container">
          <div className="toolbar">
            <h1 className="title">Управление пользователями</h1>
            <button className="btn btn--secondary" onClick={() => navigate('/')}>
              ← Назад в каталог
            </button>
          </div>

          {loading ? (
            <div className="empty">Загрузка...</div>
          ) : (
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Email</th>
                    <th>Имя</th>
                    <th>Фамилия</th>
                    <th>Роль</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td className="user-id">{u.id}</td>
                      <td>{u.email}</td>
                      <td>{u.first_name}</td>
                      <td>{u.last_name}</td>
                      <td>
                        <span className={`role-badge role-${u.role}`}>
                          {u.role === 'admin' ? 'Администратор' : u.role === 'seller' ? 'Продавец' : 'Пользователь'}
                        </span>
                      </td>
                      <td className="actions">
                        <button 
                          className="btn btn--small" 
                          onClick={() => openEditModal(u)}
                        >
                          ✎ Редактировать
                        </button>
                        <button 
                          className="btn btn--small btn--danger" 
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          disabled={u.email === user?.email}
                        >
                          🗑 Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Модальное окно редактирования */}
      {modalOpen && (
        <div className="backdrop" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <div className="modal__title">Редактирование пользователя</div>
              <button className="iconBtn" onClick={closeModal}>✕</button>
            </div>
            <form className="form" onSubmit={handleUpdateUser}>
              <label className="label">
                Email
                <input
                  className="input"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label className="label">
                Имя
                <input
                  className="input"
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label className="label">
                Фамилия
                <input
                  className="input"
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label className="label">
                Роль
                <select
                  className="input"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                >
                  <option value="user">Пользователь</option>
                  <option value="seller">Продавец</option>
                  <option value="admin">Администратор</option>
                </select>
              </label>
              <div className="modal__footer">
                <button type="button" className="btn" onClick={closeModal}>Отмена</button>
                <button type="submit" className="btn btn--primary">Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="footer">
        <div className="footer__inner">
          © {new Date().getFullYear()} ТехноМаркет - Панель администратора
        </div>
      </footer>
    </div>
  );
}