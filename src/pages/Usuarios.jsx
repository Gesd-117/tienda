import React, { useRef } from 'react';
import { useEffect, useState } from "react";
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

const API_USUARIOS = 'http://localhost:3000/api/usuarios';
const API_ROLES = 'http://localhost:3000/api/roles';

const Usuarios = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [globalFilter, setGlobalFilter] = useState('');

  // Campos para formulario Crear/Editar
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefonos, setTelefonos] = useState('');
  const [clave, setClave] = useState(''); // Para crear, cambiar contraseña
  const [direccion, setDireccion] = useState('');
  const [idestatus, setIdestatus] = useState(1);
  const [idrol, setIdrol] = useState('');

  const toast = useRef(null);

  const getDatos = async () => {
    try {
      const [usuariosRes, rolesRes] = await Promise.all([
        fetch(API_USUARIOS),
        fetch(API_ROLES)
      ]);
      if (!usuariosRes.ok || !rolesRes.ok) throw new Error('Error al cargar datos');

      const usuariosData = await usuariosRes.json();
      const rolesData = await rolesRes.json();

      setUsuarios(usuariosData);
      setRoles(rolesData);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    getDatos();
  }, []);

  // Eliminar usuario
  const eliminarUsuario = async (usuario) => {
    try {
      const response = await fetch(`${API_USUARIOS}/${usuario.idusuario}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(`Error ${response.status}`);
      setUsuarios(prev => prev.filter(u => u.idusuario !== usuario.idusuario));
      toast.current.show({ severity: 'success', summary: 'Éxito', detail: 'Usuario eliminado', life: 3000 });
    } catch (err) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar', life: 5000 });
    }
  };

  const confirmarEliminar = (usuario) => {
    confirmDialog({
      message: `¿Está seguro de eliminar el usuario "${usuario.nombre} ${usuario.apellido}"?`,
      header: 'Confirmar',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: () => eliminarUsuario(usuario)
    });
  };

  // Abrir modal (crear o editar)
  const abrirModal = (usuario = null) => {
    if (usuario) {
      setUsuarioEditando(usuario);
      setNombre(usuario.nombre || '');
      setApellido(usuario.apellido || '');
      setCorreo(usuario.correo || '');
      setTelefonos(usuario.telefonos || '');
      setClave(''); // No mostrar clave por seguridad
      setDireccion(usuario.direccion || '');
      setIdestatus(usuario.idestatus || 1);
      setIdrol(usuario.idrol || '');
      setEditando(true);
    } else {
      setUsuarioEditando(null);
      setNombre('');
      setApellido('');
      setCorreo('');
      setTelefonos('');
      setClave('');
      setDireccion('');
      setIdestatus(1);
      setIdrol('');
      setEditando(false);
    }
    setModalVisible(true);
  };

  const cerrarModal = () => {
    setModalVisible(false);
  };

  // Guardar usuario (crear o editar)
  const guardarUsuario = async () => {
    if (!nombre.trim() || !apellido.trim() || !correo.trim() || !idrol) {
      toast.current.show({ severity: 'warn', summary: 'Advertencia', detail: 'Nombre, apellido, correo y rol son obligatorios', life: 3000 });
      return;
    }

    try {
      const method = editando ? 'PUT' : 'POST';
      const url = editando ? `${API_USUARIOS}/${usuarioEditando.idusuario}` : API_USUARIOS;

      const bodyData = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        correo: correo.trim(),
        telefonos: telefonos.trim() || null,
        direccion: direccion.trim() || null,
        idestatus,
        idrol,
      };
      // Solo enviar clave si se escribe (para crear o actualizar contraseña)
      if (clave.trim()) {
        bodyData.clave = clave.trim();
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error desconocido');
      }

      toast.current.show({ severity: 'success', summary: 'Éxito', detail: editando ? 'Usuario actualizado' : 'Usuario creado', life: 3000 });
      cerrarModal();
      getDatos();
    } catch (err) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: err.message || 'No se pudo guardar', life: 5000 });
    }
  };

  const statusBodyTemplate = (rowData) => (rowData.idestatus === 1 ? 'Activo' : 'Inactivo');

  const rolBodyTemplate = (rowData) => {
    const rol = roles.find(r => r.idrol === rowData.idrol);
    return rol ? rol.rol : 'Sin rol';
  };

  if (loading) return <div className="text-center py-5">Cargando Usuarios...</div>;
  if (error) return <div className="text-center py-5 text-danger">Error: {error}</div>;

  return (
    <div className="container">
      <Toast ref={toast} />
      <ConfirmDialog />
      <h4 className="text-center pt-5 pb-3">Usuarios</h4>

      <div className="row my-4">
        <div className="col-md-6">
          <input type="text" placeholder="Buscar en usuarios..." className="form-control" value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} />
        </div>
        <div className="col-md-6 text-end">
          <Button label="Agregar Usuario" icon="pi pi-plus" onClick={() => abrirModal()} className="p-button-success" />
        </div>
      </div>

      <div className="card">
        <DataTable
          value={usuarios}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25]}
          globalFilter={globalFilter}
          emptyMessage="No se encontraron usuarios."
          sortField="nombre"
          sortOrder={1}
          stripedRows
        >
          <Column field="idusuario" header="ID" sortable style={{ textAlign: 'center', width: '8%' }} />
          <Column field="nombre" header="Nombre" sortable style={{ width: '15%' }} />
          <Column field="apellido" header="Apellido" sortable style={{ width: '15%' }} />
          <Column field="correo" header="Correo" sortable style={{ width: '20%' }} />
          <Column field="telefonos" header="Teléfono(s)" sortable style={{ width: '15%' }} />
          <Column field="direccion" header="Dirección" style={{ width: '20%' }} />
          <Column field="idestatus" header="Estatus" body={statusBodyTemplate} sortable style={{ textAlign: 'center', width: '10%' }} />
          <Column header="Rol" body={rolBodyTemplate} sortable style={{ width: '15%' }} />
          <Column
            header="Acciones"
            style={{ textAlign: 'center', width: '12%' }}
            body={rowData => (
              <div className="flex justify-content-center gap-2">
                <Button icon="pi pi-pencil" rounded text severity="info" onClick={() => abrirModal(rowData)} />
                <Button icon="pi pi-trash" rounded text severity="danger" onClick={() => confirmarEliminar(rowData)} />
              </div>
            )}
          />
        </DataTable>
      </div>

      <Dialog
        header={editando ? "Editar Usuario" : "Nuevo Usuario"}
        visible={modalVisible}
        style={{ width: '50vw' }}
        onHide={cerrarModal}
        footer={
          <>
            <Button label="Cancelar" icon="pi pi-times" onClick={cerrarModal} className="p-button-text" />
            <Button label="Guardar" icon="pi pi-check" onClick={guardarUsuario} />
          </>
        }
      >
        <div className="formgrid grid">
          <div className="field col-12 md:col-6 mb-3">
            <label htmlFor="nombre" className="font-bold">Nombre *</label>
            <InputText className='form-control' id="nombre" value={nombre} onChange={e => setNombre(e.target.value)} />
          </div>
          
          <div className="field col-12 md:col-6 mb-3">
            <label htmlFor="apellido" className="font-bold">Apellido *</label>
            <InputText className='form-control' id="apellido" value={apellido} onChange={e => setApellido(e.target.value)} />
          </div>

          <div className="field col-12 md:col-6 mb-3">
            <label htmlFor="correo" className="font-bold">Correo *</label>
            <InputText className='form-control' id="correo" type="email" value={correo} onChange={e => setCorreo(e.target.value)} />
          </div>

          <div className="field col-12 md:col-6 mb-3">
            <label htmlFor="telefonos" className="font-bold">Teléfono(s)</label>
            <InputText className='form-control' id="telefonos" value={telefonos} onChange={e => setTelefonos(e.target.value)} />

          </div>
          <div className="field col-12 mb-3">
            <label htmlFor="direccion" className="font-bold">Dirección</label>
            <InputText className='form-control' id="direccion" value={direccion} onChange={e => setDireccion(e.target.value)} />
          </div>

          <div className="field col-12 md:col-6 mb-3">
            <label htmlFor="clave" className="font-bold">Clave {editando ? "(dejar vacío para no cambiar)" : "*"}</label>
            <InputText className='form-control' id="clave" type="password" value={clave} onChange={e => setClave(e.target.value)} />
          </div>

          <div className="field col-12 md:col-6 mb-3">
            <label className="form-bold">Rol *</label>
            <Dropdown 
              className='form-select'
              value={idrol}
              options={roles}
              onChange={e => setIdrol(e.value)}
              optionLabel="rol"
              optionValue="idrol"
              placeholder="Seleccione un rol"
            />
          </div>
          <div className="field col-12 mb-3">
            <label className="font-bold">Estatus</label>
            <div>
              <label>
                <input type="radio" value={1} checked={idestatus === 1} onChange={() => setIdestatus(1)} /> Activo
              </label>
              <label style={{ marginLeft: 20 }}>
                <input type="radio" value={2} checked={idestatus === 2} onChange={() => setIdestatus(2)} /> Inactivo
              </label>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default Usuarios;
