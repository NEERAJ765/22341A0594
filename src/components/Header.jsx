import React, { useEffect, useState } from "react";
const Header = () => {
    const [todos, setTodos] = useState([]);
  useEffect(() => {
    fetch("https://jsonplaceholder.typicode.com/todos")
      .then(res => res.json())
      .then(data => setTodos(data));
  }, []);

  return (
    <>
    <h2 className="text-xl text-white justify-center flex items-center p-3 font-bold m-2 ">Todos List</h2>
    <div className="p-4 text-white justify-center flex px-5 py-4 m-10 items-center">
      <table className=" border border-gray-400 w-full">
        <thead>
          <tr>
            <th className="border p-2">ID</th>
            <th className="border p-2">title</th>
            <th className="border p-2">status</th>
          </tr>
        </thead>
        <tbody>
          {todos.map(todo => (
            <tr key={todo.id}>
              <td className="border p-2">{todo.id}</td>
              <td className="border p-2">{todo.title}</td>
              <td className="border p-2">{todo.completed ? "Completed" : "Pending"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

        <div className="flex justify-center items-center text-white">
                <button className="border border-white " onClick={() => setTodos([])}>button</button>
        </div>
    </>
  );
}
    
  


export default Header